import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { RazorpayCheckout, type RzpOrder } from "@/src/components/RazorpayCheckout";
import { useAuth } from "@/src/lib/auth-context";
import { hasSupabase, payments, realPayments } from "@/src/lib/supabase";
import { colors, radius, spacing } from "@/src/theme/tokens";

type Step = "review" | "processing" | "success" | "error";

function formatINR(n: number) {
  return `₹${n.toLocaleString("en-IN")}`;
}

export default function PaymentScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const { batchId, amount, batchName } = useLocalSearchParams<{
    batchId: string;
    amount: string;
    batchName?: string;
  }>();
  const amountNum = Number(amount ?? 0);
  const [step, setStep] = useState<Step>("review");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [order, setOrder] = useState<RzpOrder | null>(null);
  const [showCheckout, setShowCheckout] = useState(false);

  async function payNow() {
    if (!session) return;
    setErrorMsg(null);

    // ---- REAL: Supabase Edge Functions + Razorpay WebView checkout ----
    if (hasSupabase) {
      setStep("processing");
      try {
        const ord = await realPayments.createOrder(batchId!);
        setOrder(ord);
        setStep("review");
        setShowCheckout(true);
      } catch (e: any) {
        setErrorMsg(e?.message ?? "Could not start payment");
        setStep("error");
      }
      return;
    }

    // ---- MOCK: fully simulated create + verify ----
    setStep("processing");
    try {
      const ord = await payments.createOrder(session.user.id, batchId!, amountNum);
      await new Promise((r) => setTimeout(r, 1400));
      await payments.verifyAndActivate(session.user.id, batchId!, ord.razorpay_order_id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setStep("success");
    } catch (e: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setErrorMsg(e?.message ?? "Payment failed");
      setStep("error");
    }
  }

  async function onCheckoutSuccess(r: {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
  }) {
    setShowCheckout(false);
    setStep("processing");
    try {
      await realPayments.verify({ batchId: batchId!, ...r });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setStep("success");
    } catch (e: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setErrorMsg(e?.message ?? "Payment could not be verified");
      setStep("error");
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.headerRow}>
        <Pressable testID="payment-close" onPress={() => router.back()} style={styles.close} hitSlop={12}>
          <Feather name="x" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Checkout</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {step === "review" && (
          <>
            <View style={styles.card}>
              <Text style={styles.cardLabel}>ORDER SUMMARY</Text>
              <Text style={styles.cardTitle}>{batchName ?? "Batch enrollment"}</Text>
              <View style={styles.divider} />
              <View style={styles.rowLine}>
                <Text style={styles.rowLabel}>Program fee</Text>
                <Text style={styles.rowValue}>{formatINR(amountNum)}</Text>
              </View>
              <View style={styles.rowLine}>
                <Text style={styles.rowLabel}>Taxes</Text>
                <Text style={styles.rowValue}>Included</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.rowLine}>
                <Text style={[styles.rowLabel, { fontWeight: "500", color: colors.onSurface }]}>Total</Text>
                <Text style={styles.total}>{formatINR(amountNum)}</Text>
              </View>
            </View>

            <View style={styles.gatewayCard}>
              <View style={styles.gatewayIcon}>
                <Feather name="credit-card" size={18} color={colors.brand} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.gatewayTitle}>Razorpay{hasSupabase ? "" : " (Test mode)"}</Text>
                <Text style={styles.gatewaySub}>
                  {hasSupabase
                    ? "Secure payment via Razorpay Checkout."
                    : "Mock checkout. No real money is charged."}
                </Text>
              </View>
            </View>
          </>
        )}

        {step === "processing" && (
          <View style={styles.centerBig}>
            <ActivityIndicator size="large" color={colors.brand} />
            <Text style={styles.centerTitle}>Processing payment…</Text>
            <Text style={styles.centerSub}>Please don&apos;t close the app.</Text>
          </View>
        )}

        {step === "success" && (
          <View style={styles.centerBig} testID="payment-success">
            <View style={styles.successIcon}>
              <Feather name="check" size={36} color={colors.onBrandPrimary} />
            </View>
            <Text style={styles.centerTitle}>Payment successful</Text>
            <Text style={styles.centerSub}>You&apos;re enrolled. Your classes are now unlocked.</Text>
          </View>
        )}

        {step === "error" && (
          <View style={styles.centerBig}>
            <View style={styles.errIcon}>
              <Feather name="alert-triangle" size={30} color={colors.error} />
            </View>
            <Text style={styles.centerTitle}>Payment failed</Text>
            <Text style={styles.centerSub}>{errorMsg ?? "Something went wrong."}</Text>
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        {step === "review" && (
          <Pressable
            testID="payment-pay-button"
            onPress={payNow}
            style={({ pressed }) => [styles.payBtn, pressed && { opacity: 0.9 }]}
          >
            <Text style={styles.payBtnText}>Pay {formatINR(amountNum)}</Text>
          </Pressable>
        )}
        {step === "success" && (
          <Pressable
            testID="payment-goto-class-button"
            onPress={() => router.replace({ pathname: "/class/[batchId]/subjects", params: { batchId: batchId! } })}
            style={({ pressed }) => [styles.payBtn, pressed && { opacity: 0.9 }]}
          >
            <Text style={styles.payBtnText}>Go to Class</Text>
          </Pressable>
        )}
        {step === "error" && (
          <Pressable
            testID="payment-retry-button"
            onPress={payNow}
            style={({ pressed }) => [styles.payBtn, pressed && { opacity: 0.9 }]}
          >
            <Text style={styles.payBtnText}>Try again</Text>
          </Pressable>
        )}
      </View>

      {order && session && (
        <RazorpayCheckout
          visible={showCheckout}
          order={order}
          studentName={session.user.full_name}
          studentEmail={session.user.email}
          batchName={batchName ?? "Batch enrollment"}
          onSuccess={onCheckoutSuccess}
          onClose={() => {
            setShowCheckout(false);
            setStep("review");
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
  },
  close: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: 16, fontWeight: "500", color: colors.onSurface },
  scroll: { padding: spacing.lg, gap: spacing.md, flexGrow: 1 },
  card: {
    padding: spacing.lg,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  cardLabel: { fontSize: 11, color: colors.muted, letterSpacing: 0.6 },
  cardTitle: { fontSize: 17, fontWeight: "500", color: colors.onSurface },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginVertical: spacing.sm },
  rowLine: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  rowLabel: { fontSize: 14, color: colors.onSurfaceSecondary },
  rowValue: { fontSize: 14, color: colors.onSurface },
  total: { fontSize: 20, fontWeight: "500", color: colors.brand },
  gatewayCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  gatewayIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.brandTertiary,
    alignItems: "center",
    justifyContent: "center",
  },
  gatewayTitle: { fontSize: 14, fontWeight: "500", color: colors.onSurface },
  gatewaySub: { fontSize: 12, color: colors.muted, marginTop: 2 },
  centerBig: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: spacing["3xl"], gap: spacing.md },
  successIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.success,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  errIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#FEE2E2",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  centerTitle: { fontSize: 20, fontWeight: "500", color: colors.onSurface },
  centerSub: { fontSize: 14, color: colors.muted, textAlign: "center", maxWidth: 300 },
  footer: {
    padding: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.divider,
    backgroundColor: colors.surface,
  },
  payBtn: {
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.brand,
    alignItems: "center",
    justifyContent: "center",
  },
  payBtnText: { color: colors.onBrandPrimary, fontSize: 16, fontWeight: "500" },
});
