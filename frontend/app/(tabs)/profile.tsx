import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/src/lib/auth-context";
import { db } from "@/src/lib/supabase";
import type { Batch, Enrollment, Payment } from "@/src/lib/types";
import { colors, radius, spacing } from "@/src/theme/tokens";

function initials(name: string) {
  const parts = name.trim().split(" ").filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase();
}
function formatINR(n: number) {
  return `₹${n.toLocaleString("en-IN")}`;
}

export default function ProfileScreen() {
  const router = useRouter();
  const { session, signOut } = useAuth();
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [batchMap, setBatchMap] = useState<Record<string, Batch>>({});
  const [payments, setPayments] = useState<Payment[]>([]);
  const load = useCallback(async () => {
    if (!session) return;
    const [enrolls, pays, batches] = await Promise.all([
      db.getMyEnrollments(session.user.id), db.getMyPayments(session.user.id), db.getBatches(),
    ]);
    setEnrollments(enrolls.filter(e => e.status === "active"));
    setPayments(pays);
    setBatchMap(Object.fromEntries(batches.map(b => [b.id, b])));
  }, [session]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  if (!session) return null;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.pageHeader}>
          <View><Text style={styles.kicker}>YOUR ACCOUNT</Text><Text style={styles.title}>Profile</Text></View>
          <View style={styles.headerIcon}><Feather name="user" size={20} color={colors.brand}/></View>
        </View>
        <View style={styles.userCard}>
          <View style={styles.identityRow}>
            <View style={styles.avatar}><Text style={styles.avatarText}>{initials(session.user.full_name)}</Text></View>
            <View style={styles.identityCopy}>
              <Text style={styles.userName} testID="profile-user-name">{session.user.full_name}</Text>
              <Text style={styles.userEmail}>{session.user.email}</Text>
              {session.user.phone && <Text style={styles.userEmail}>{session.user.phone}</Text>}
            </View>
          </View>
          <View style={styles.profileDivider}/>
          <View style={styles.accountLabel}><Feather name="check-circle" size={14} color={colors.success}/><Text style={styles.accountLabelText}>Account details</Text></View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>MY BATCHES</Text><Text style={styles.sectionCount}>{enrollments.length}</Text></View>
          {enrollments.length === 0 ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIcon}><Feather name="book-open" size={22} color={colors.brand}/></View>
              <Text testID="profile-enrollment-status" style={styles.enrollText}>You haven’t purchased any batch yet.</Text>
              <Pressable testID="profile-browse-button" onPress={() => router.push("/(tabs)")} style={({pressed})=>[styles.enrollBtn,pressed&&{opacity:.85}]}>
                <Text style={styles.enrollBtnText}>Explore batches</Text><Feather name="arrow-right" size={16} color={colors.onBrandPrimary}/>
              </Pressable>
            </View>
          ) : enrollments.map(e => {
            const b = batchMap[e.batch_id];
            return <Pressable key={e.id} testID={`profile-batch-${e.batch_id}`} onPress={() => router.push({pathname:"/class/[batchId]/subjects",params:{batchId:e.batch_id}})} style={({pressed})=>[styles.batchRow,pressed&&styles.pressed]}>
              <View style={styles.batchIcon}><Feather name="play-circle" size={21} color={colors.brand}/></View>
              <View style={{flex:1}}><Text style={styles.batchName} numberOfLines={1}>{b?.name??"Batch"}</Text><View style={styles.activePill}><View style={styles.activeDot}/><Text style={styles.activeText} testID="profile-enrollment-status">Active enrollment</Text></View></View>
              <Feather name="chevron-right" size={18} color={colors.muted}/>
            </Pressable>;
          })}
        </View>

        {payments.length > 0 && <View style={styles.section}>
          <Text style={styles.sectionTitle}>PAYMENT HISTORY</Text>
          {payments.map(p => <View key={p.id} style={styles.payRow} testID={`payment-row-${p.id}`}>
            <View style={styles.paymentIcon}><Feather name="credit-card" size={18} color={colors.onSurfaceSecondary}/></View>
            <View style={{flex:1}}><Text style={styles.payTitle}>{formatINR(p.amount)}</Text><Text style={styles.payMeta}>{new Date(p.created_at).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}</Text></View>
            <View style={[styles.payBadge,{backgroundColor:p.status==="paid"?colors.brandTertiary:p.status==="failed"?"#FEE2E2":colors.surfaceTertiary}]}><Text style={[styles.payBadgeText,{color:p.status==="paid"?colors.brand:p.status==="failed"?colors.error:colors.muted}]}>{p.status.toUpperCase()}</Text></View>
          </View>)}
        </View>}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>SUPPORT & INFORMATION</Text>
          <View style={styles.listWrap}>
            <SettingsRow icon="help-circle" label="Help & Support" testID="settings-support" onPress={()=>router.push("/legal/support")}/>
            <SettingsRow icon="shield" label="Privacy Policy" testID="settings-privacy" onPress={()=>router.push("/legal/privacy")}/>
            <SettingsRow icon="file-text" label="Terms & Conditions" onPress={()=>router.push("/legal/terms")}/>
            <SettingsRow icon="credit-card" label="Refund & Cancellation" onPress={()=>router.push("/legal/refunds")}/>
            <SettingsRow icon="copyright" label="Content & Copyright" onPress={()=>router.push("/legal/copyright")}/>
            <SettingsRow icon="info" label="About Knowledge" testID="settings-about" onPress={()=>router.push("/legal/about")}/>
            <SettingsRow icon="user-x" label="Delete Account" onPress={()=>router.push("/legal/delete-account")} destructive/>
          </View>
        </View>
        <Pressable testID="profile-logout-button" onPress={async()=>{await signOut();router.replace("/auth/login");}} style={({pressed})=>[styles.logout,pressed&&styles.pressed]}>
          <Feather name="log-out" size={17} color={colors.error}/><Text style={styles.logoutText}>Sign out</Text>
        </Pressable>
        <Text style={styles.footer}>Knowledge · Learn at your pace</Text>
      </ScrollView>
    </SafeAreaView>
  );
}
function SettingsRow({icon,label,testID,onPress,destructive}:{icon:React.ComponentProps<typeof Feather>["name"];label:string;testID?:string;onPress:()=>void;destructive?:boolean}) {
  return <Pressable testID={testID} onPress={onPress} style={({pressed})=>[styles.settingRow,pressed&&styles.pressed]}>
    <View style={[styles.settingIcon,{backgroundColor:destructive?"#FEE2E2":colors.surfaceTertiary}]}><Feather name={icon} size={17} color={destructive?colors.error:colors.onSurfaceSecondary}/></View>
    <Text style={[styles.settingLabel,destructive&&{color:colors.error}]}>{label}</Text><Feather name="chevron-right" size={16} color={colors.muted}/>
  </Pressable>;
}
const styles=StyleSheet.create({
  safe:{flex:1,backgroundColor:colors.surface},scroll:{padding:spacing.lg,paddingBottom:130},
  pageHeader:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",marginBottom:spacing.lg},
  kicker:{fontSize:10,fontWeight:"700",letterSpacing:1.5,color:colors.brand,marginBottom:5},
  title:{fontSize:28,fontWeight:"700",color:colors.onSurface,letterSpacing:-.5},
  headerIcon:{width:42,height:42,borderRadius:radius.md,backgroundColor:colors.brandTertiary,alignItems:"center",justifyContent:"center"},
  userCard:{padding:spacing.lg,backgroundColor:colors.surfaceSecondary,borderRadius:radius.lg,borderWidth:1,borderColor:colors.border,marginBottom:spacing.xl},
  identityRow:{flexDirection:"row",alignItems:"center",gap:spacing.md},
  avatar:{width:64,height:64,borderRadius:radius.pill,backgroundColor:colors.brand,alignItems:"center",justifyContent:"center"},
  avatarText:{color:colors.onBrandPrimary,fontSize:22,fontWeight:"700"},
  identityCopy:{flex:1},userName:{fontSize:17,fontWeight:"700",color:colors.onSurface},userEmail:{fontSize:12,color:colors.muted,marginTop:4},
  profileDivider:{height:StyleSheet.hairlineWidth,backgroundColor:colors.divider,marginVertical:spacing.md},
  accountLabel:{flexDirection:"row",alignItems:"center",gap:7},accountLabelText:{fontSize:12,color:colors.onSurfaceSecondary,fontWeight:"500"},
  section:{marginBottom:spacing.xl},sectionHeading:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",marginBottom:spacing.md},
  sectionTitle:{fontSize:11,fontWeight:"700",color:colors.muted,letterSpacing:1,marginBottom:spacing.md},
  sectionCount:{fontSize:11,fontWeight:"600",color:colors.brand,backgroundColor:colors.brandTertiary,paddingHorizontal:10,paddingVertical:4,borderRadius:radius.pill,marginBottom:spacing.md},
  emptyCard:{alignItems:"flex-start",padding:spacing.lg,backgroundColor:colors.surfaceSecondary,borderRadius:radius.lg,borderWidth:1,borderColor:colors.border,gap:spacing.md},
  emptyIcon:{width:42,height:42,borderRadius:radius.md,backgroundColor:colors.brandTertiary,alignItems:"center",justifyContent:"center"},
  enrollText:{fontSize:13,color:colors.onSurfaceSecondary,lineHeight:20},
  enrollBtn:{flexDirection:"row",alignItems:"center",gap:8,backgroundColor:colors.brand,paddingHorizontal:spacing.lg,paddingVertical:11,borderRadius:radius.md},
  enrollBtnText:{color:colors.onBrandPrimary,fontSize:13,fontWeight:"600"},
  batchRow:{flexDirection:"row",alignItems:"center",gap:spacing.md,padding:spacing.lg,backgroundColor:colors.surfaceSecondary,borderRadius:radius.lg,borderWidth:1,borderColor:colors.border,marginBottom:spacing.sm},
  batchIcon:{width:44,height:44,borderRadius:radius.md,backgroundColor:colors.brandTertiary,alignItems:"center",justifyContent:"center"},
  batchName:{fontSize:15,fontWeight:"600",color:colors.onSurface},activePill:{flexDirection:"row",alignItems:"center",gap:6,marginTop:5},
  activeDot:{width:7,height:7,borderRadius:4,backgroundColor:colors.success},activeText:{fontSize:11,color:colors.success,fontWeight:"600"},
  payRow:{flexDirection:"row",alignItems:"center",gap:spacing.md,padding:spacing.md,backgroundColor:colors.surfaceSecondary,borderRadius:radius.md,borderWidth:1,borderColor:colors.border,marginBottom:spacing.sm},
  paymentIcon:{width:38,height:38,borderRadius:radius.md,backgroundColor:colors.surfaceTertiary,alignItems:"center",justifyContent:"center"},
  payTitle:{fontSize:15,fontWeight:"600",color:colors.onSurface},payMeta:{fontSize:12,color:colors.muted,marginTop:3},
  payBadge:{paddingHorizontal:spacing.md,paddingVertical:5,borderRadius:radius.pill},payBadgeText:{fontSize:10,fontWeight:"700",letterSpacing:.5},
  listWrap:{backgroundColor:colors.surfaceSecondary,borderRadius:radius.lg,borderWidth:1,borderColor:colors.border,overflow:"hidden"},
  settingRow:{flexDirection:"row",alignItems:"center",gap:spacing.md,paddingHorizontal:spacing.md,paddingVertical:spacing.md,borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:colors.divider,minHeight:58},
  settingIcon:{width:34,height:34,borderRadius:radius.md,alignItems:"center",justifyContent:"center"},
  settingLabel:{flex:1,fontSize:14,fontWeight:"500",color:colors.onSurface},
  logout:{flexDirection:"row",alignItems:"center",justifyContent:"center",gap:spacing.sm,height:50,borderRadius:radius.md,backgroundColor:colors.surfaceSecondary,borderWidth:1,borderColor:"#FEE2E2"},
  logoutText:{color:colors.error,fontWeight:"600",fontSize:14},pressed:{opacity:.75},footer:{textAlign:"center",fontSize:11,color:colors.muted,marginTop:spacing.lg},
});