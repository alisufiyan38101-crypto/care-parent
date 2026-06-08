import React, { useEffect, useState } from 'react';
import {
  View, Text, ActivityIndicator, StyleSheet,
  TouchableOpacity, Alert, ScrollView
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '@/app/lib/supabase';
import { Colors } from '@/app/constants/colors';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/app/context/AuthContext';

// Maps error reason codes to user-friendly messages
const ERROR_MESSAGES = {
  no_token:        { icon: 'alert-circle', title: 'Invalid Link', body: 'This invitation link is missing required information.' },
  not_found:       { icon: 'search',       title: 'Not Found',    body: 'This invitation link is invalid or does not exist.' },
  already_accepted:{ icon: 'checkmark-circle', title: 'Already Accepted', body: 'This invitation has already been used. Please sign in to your account.' },
  expired:         { icon: 'time',          title: 'Link Expired', body: 'This invitation link has expired. Please ask the sender to send a new one.' },
  email_mismatch:  { icon: 'person-remove', title: 'Wrong Account', body: 'You are signed in with a different email. Please sign in with the invited email address.' },
  generic:         { icon: 'warning',       title: 'Something went wrong', body: 'An unexpected error occurred. Please try again or contact support.' },
};

export default function AcceptInviteScreen() {
  const { token } = useLocalSearchParams();
  const router = useRouter();
  const { user, fetchProfile } = useAuth();

  const [stage, setStage] = useState('loading'); // loading | valid | error | accepting | success
  const [invite, setInvite] = useState(null);
  const [errorKey, setErrorKey] = useState('generic');

  // ─── Validate token on mount ──────────────────────────────
  useEffect(() => {
    if (!token) {
      setErrorKey('no_token');
      setStage('error');
      return;
    }
    validateToken();
  }, [token]);

  // ─── Re-check email match when user logs in ───────────────
  useEffect(() => {
    if (stage === 'valid' && invite && user) {
      const authedEmail = user.email?.toLowerCase();
      const invitedEmail = invite.invited_email?.toLowerCase();
      if (authedEmail !== invitedEmail) {
        setErrorKey('email_mismatch');
        setStage('error');
      }
    }
  }, [user, stage, invite]);

  const validateToken = async () => {
    setStage('loading');
    try {
      // Use the secure validate function (bypasses RLS anon restrictions)
      const { data, error } = await supabase
        .rpc('validate_invite_token', { p_token: token });

      if (error || !data || data.length === 0) {
        setErrorKey('not_found');
        setStage('error');
        return;
      }

      const row = data[0];

      if (!row.is_valid) {
        setErrorKey(row.error_reason || 'generic');
        setStage('error');
        return;
      }

      setInvite(row);
      setStage('valid');
    } catch (err) {
      console.error('Token validation error:', err);
      setErrorKey('generic');
      setStage('error');
    }
  };

 const handleAccept = async () => {
    if (!user) {
      router.push({
        pathname: '/(auth)/signup',
        params: { token, email: invite.invited_email, inviterName: invite.inviter_name },
      });
      return;
    }

    const authedEmail  = user.email?.toLowerCase();
    const invitedEmail = invite.invited_email?.toLowerCase();
    if (authedEmail !== invitedEmail) {
      setErrorKey('email_mismatch');
      setStage('error');
      return;
    }

    setStage('accepting');
    try {
      /* 1. Mark invitation accepted */
      const { error: updateError } = await supabase
        .from('invitations')
        .update({
          status:      'accepted',
          accepted_at: new Date().toISOString(),
          accepted_by: user.id,
        })
        .eq('token', token)
        .eq('status', 'pending');

      if (updateError) throw updateError;

      /* 2. Get inviter's user ID */
      let inviterUserId = invite.invited_by || null;

      if (!inviterUserId && invite.inviter_email) {
        const { data: inviterProfile } = await supabase
          .from('profiles')
          .select('id')
          .eq('email', invite.inviter_email)
          .maybeSingle();
        inviterUserId = inviterProfile?.id || null;
      }

      console.log('Inviter user ID:', inviterUserId);

      /* 3. Create connection in connected_users — same logic as web page */
      if (inviterUserId && inviterUserId !== user.id) {
        // Always store smaller UUID as user_a for consistency
        const [userA, userB] = user.id < inviterUserId
          ? [user.id, inviterUserId]
          : [inviterUserId, user.id];

        // Check if connection already exists
        const { data: existing } = await supabase
          .from('connected_users')
          .select('id')
          .eq('user_a', userA)
          .eq('user_b', userB)
          .maybeSingle();

        if (!existing) {
          const { error: connError } = await supabase
            .from('connected_users')
            .insert({
              user_a:       userA,
              user_b:       userB,
              connected_at: new Date().toISOString(),
            });

          if (connError) console.error('Connection insert error:', connError);
        }
      }

      /* 4. Refresh profile */
      await fetchProfile(user.id);

      setStage('success');
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not accept invitation. Please try again.');
      setStage('valid');
    }
  };

  const handleLoginWithInvite = () => {
    router.push({
      pathname: '/(auth)/login',
      params: { redirectToken: token },
    });
  };

  // ─── Render: Loading ──────────────────────────────────────
  if (stage === 'loading' || stage === 'accepting') {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>
          {stage === 'accepting' ? 'Accepting invitation...' : 'Validating your invitation...'}
        </Text>
      </View>
    );
  }

  // ─── Render: Error ────────────────────────────────────────
  if (stage === 'error') {
    const err = ERROR_MESSAGES[errorKey] || ERROR_MESSAGES.generic;
    return (
      <View style={styles.center}>
        <View style={styles.errorCard}>
          <Ionicons
            name={err.icon}
            size={64}
            color={errorKey === 'already_accepted' ? Colors.success : Colors.danger}
          />
          <Text style={styles.errorTitle}>{err.title}</Text>
          <Text style={styles.errorBody}>{err.body}</Text>

          {errorKey === 'already_accepted' ? (
            <TouchableOpacity style={styles.primaryBtn} onPress={() => router.replace('/(auth)/login')}>
              <Text style={styles.primaryBtnText}>Sign In</Text>
            </TouchableOpacity>
          ) : errorKey === 'email_mismatch' ? (
            <>
              <TouchableOpacity style={styles.primaryBtn} onPress={async () => {
                await supabase.auth.signOut();
                router.replace({ pathname: '/(auth)/login', params: { redirectToken: token } });
              }}>
                <Text style={styles.primaryBtnText}>Sign in with correct account</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.ghostBtn} onPress={() => router.replace('/(auth)/login')}>
                <Text style={styles.ghostBtnText}>Go to login</Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity style={styles.primaryBtn} onPress={() => router.replace('/(auth)/login')}>
              <Text style={styles.primaryBtnText}>Go to Login</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  }

  // ─── Render: Success ──────────────────────────────────────
  if (stage === 'success') {
    return (
      <View style={styles.center}>
        <View style={styles.successCard}>
          <Text style={styles.successEmoji}>🎉</Text>
          <Text style={styles.successTitle}>You're in!</Text>
          <Text style={styles.successBody}>
            You are now connected with {invite?.inviter_name}. Welcome to DoulaLink!
          </Text>
          <TouchableOpacity style={styles.primaryBtn} onPress={() => router.replace('/(tabs)/summary')}>
            <Text style={styles.primaryBtnText}>Continue</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // ─── Render: Valid invite card ────────────────────────────
  return (
    <ScrollView contentContainerStyle={styles.center}>
      <View style={styles.inviteCard}>
        {/* Header */}
        <View style={styles.inviteHeader}>
          <Ionicons name="heart-circle" size={56} color={Colors.primary} />
          <Text style={styles.inviteTitle}>You're Invited!</Text>
          <Text style={styles.inviteSubtitle}>
            <Text style={styles.inviterHighlight}>{invite?.inviter_name}</Text>
            {' '}has invited you to join DoulaLink
          </Text>
        </View>

        {/* Invite details */}
        <View style={styles.detailsBox}>
          <DetailRow icon="mail-outline" label="Invited email" value={invite?.invited_email} />
          <DetailRow icon="person-outline" label="Invited by" value={invite?.inviter_name} />
          {invite?.type && invite.type !== 'general' && (
            <DetailRow icon="briefcase-outline" label="Role" value={invite.type} />
          )}
          <DetailRow
            icon="time-outline"
            label="Expires"
            value={new Date(invite?.expires_at).toLocaleDateString('en-US', {
              month: 'long', day: 'numeric', year: 'numeric'
            })}
          />
        </View>

        {/* Security badge */}
        <View style={styles.securityBadge}>
          <Ionicons name="shield-checkmark" size={16} color={Colors.primary} />
          <Text style={styles.securityText}>Secure one-time invitation link</Text>
        </View>

        {/* CTA */}
        {user ? (
          // Already logged in — check email match then accept
          user.email?.toLowerCase() === invite?.invited_email?.toLowerCase() ? (
            <TouchableOpacity style={styles.acceptBtn} onPress={handleAccept}>
              <Ionicons name="checkmark-circle-outline" size={20} color={Colors.white} />
              <Text style={styles.acceptBtnText}>Accept Invitation</Text>
            </TouchableOpacity>
          ) : (
            <View>
              <View style={styles.warningBox}>
                <Ionicons name="warning-outline" size={18} color="#f59e0b" />
                <Text style={styles.warningText}>
                  You're signed in as {user.email}. This invite is for {invite?.invited_email}.
                </Text>
              </View>
              <TouchableOpacity style={styles.ghostBtn} onPress={async () => {
                await supabase.auth.signOut();
                router.replace({ pathname: '/(auth)/login', params: { redirectToken: token } });
              }}>
                <Text style={styles.ghostBtnText}>Switch Account</Text>
              </TouchableOpacity>
            </View>
          )
        ) : (
          // Not logged in
          <View style={styles.authOptions}>
            <TouchableOpacity style={styles.acceptBtn} onPress={handleAccept}>
              <Ionicons name="person-add-outline" size={20} color={Colors.white} />
              <Text style={styles.acceptBtnText}>Create Account & Accept</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.ghostBtn} onPress={handleLoginWithInvite}>
              <Text style={styles.ghostBtnText}>I already have an account</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

function DetailRow({ icon, label, value }) {
  return (
    <View style={styles.detailRow}>
      <Ionicons name={icon} size={18} color={Colors.textLight} />
      <View style={{ flex: 1 }}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flexGrow: 1, justifyContent: 'center', alignItems: 'center',
    backgroundColor: Colors.background, padding: 24, minHeight: '100%',
  },
  loadingText: { marginTop: 16, fontSize: 15, color: Colors.textLight },

  // Error card
  errorCard: {
    backgroundColor: Colors.white, borderRadius: 24, padding: 32,
    alignItems: 'center', width: '100%', maxWidth: 400,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08, shadowRadius: 16, elevation: 4,
  },
  errorTitle: { fontSize: 22, fontWeight: '700', color: Colors.textDark, marginTop: 16, marginBottom: 8 },
  errorBody:  { fontSize: 14, color: Colors.textLight, textAlign: 'center', lineHeight: 20, marginBottom: 24 },

  // Success card
  successCard: {
    backgroundColor: Colors.white, borderRadius: 24, padding: 32,
    alignItems: 'center', width: '100%', maxWidth: 400,
  },
  successEmoji: { fontSize: 64, marginBottom: 8 },
  successTitle: { fontSize: 26, fontWeight: '800', color: Colors.textDark, marginBottom: 8 },
  successBody:  { fontSize: 15, color: Colors.textLight, textAlign: 'center', lineHeight: 22, marginBottom: 28 },

  // Invite card
  inviteCard: {
    backgroundColor: Colors.white, borderRadius: 24, width: '100%', maxWidth: 400,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08, shadowRadius: 16, elevation: 4, overflow: 'hidden',
  },
  inviteHeader: {
    backgroundColor: Colors.chipBg, padding: 28,
    alignItems: 'center', borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  inviteTitle: { fontSize: 24, fontWeight: '800', color: Colors.textDark, marginTop: 12, marginBottom: 8 },
  inviteSubtitle: { fontSize: 15, color: Colors.textLight, textAlign: 'center', lineHeight: 22 },
  inviterHighlight: { fontWeight: '700', color: Colors.primary },

  detailsBox: { padding: 20, gap: 16 },
  detailRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  detailLabel: { fontSize: 11, color: Colors.textLight, textTransform: 'uppercase', letterSpacing: 0.5 },
  detailValue: { fontSize: 15, fontWeight: '600', color: Colors.textDark, marginTop: 2 },

  securityBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: Colors.chipBg, marginHorizontal: 20, marginBottom: 8,
    borderRadius: 8, paddingVertical: 8, paddingHorizontal: 12,
  },
  securityText: { fontSize: 12, color: Colors.primary, fontWeight: '600' },

  authOptions: { padding: 20, gap: 12 },
  acceptBtn: {
    backgroundColor: Colors.primary, borderRadius: 14, height: 52,
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8,
    marginHorizontal: 20, marginBottom: 8,
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25, shadowRadius: 8, elevation: 4,
  },
  acceptBtnText: { color: Colors.white, fontSize: 16, fontWeight: '700' },
  primaryBtn: {
    backgroundColor: Colors.primary, borderRadius: 14, height: 52,
    justifyContent: 'center', alignItems: 'center', width: '100%', marginTop: 8,
  },
  primaryBtnText: { color: Colors.white, fontSize: 16, fontWeight: '700' },
  ghostBtn: {
    borderRadius: 14, height: 48, justifyContent: 'center', alignItems: 'center',
    borderWidth: 2, borderColor: Colors.border, marginHorizontal: 20, marginBottom: 16,
  },
  ghostBtnText: { fontSize: 15, color: Colors.textLight, fontWeight: '600' },
  warningBox: {
    flexDirection: 'row', gap: 8, backgroundColor: '#fffbeb',
    borderRadius: 10, padding: 12, marginHorizontal: 20, marginBottom: 8,
    borderWidth: 1, borderColor: '#fde68a', alignItems: 'flex-start',
  },
  warningText: { flex: 1, fontSize: 13, color: '#92400e', lineHeight: 18 },
});