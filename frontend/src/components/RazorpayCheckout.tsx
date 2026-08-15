import { Feather } from "@expo/vector-icons";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView, type WebViewMessageEvent } from "react-native-webview";

import { spacing } from "@/src/theme/tokens";

export type RzpOrder = {
  order_id: string;
  key_id: string;
  amount: number; // paise
  currency: string;
};

type Props = {
  visible: boolean;
  order: RzpOrder;
  studentName: string;
  studentEmail: string;
  batchName: string;
  onSuccess: (r: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }) => void;
  onClose: () => void;
};

// Razorpay Standard Checkout inside a WebView — works in Expo Go (no native module).
export function RazorpayCheckout({
  visible,
  order,
  studentName,
  studentEmail,
  batchName,
  onSuccess,
  onClose,
}: Props) {
  const html = `<!doctype html>
<html><head><meta name="viewport" content="width=device-width, initial-scale=1" /></head>
<body style="margin:0;background:#111827">
<script src="https://checkout.razorpay.com/v1/checkout.js"></script>
<script>
  var options = {
    key: ${JSON.stringify(order.key_id)},
    amount: ${order.amount},
    currency: ${JSON.stringify(order.currency || "INR")},
    name: 'Knowledge Pin',
    description: ${JSON.stringify(batchName)},
    order_id: ${JSON.stringify(order.order_id)},
    prefill: { name: ${JSON.stringify(studentName)}, email: ${JSON.stringify(studentEmail)} },
    theme: { color: '#2B5F4A' },
    handler: function (response) {
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'success',
        razorpay_payment_id: response.razorpay_payment_id,
        razorpay_order_id: response.razorpay_order_id,
        razorpay_signature: response.razorpay_signature }));
    },
    modal: { ondismiss: function () { window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'dismissed' })); } }
  };
  var rzp = new Razorpay(options);
  rzp.on('payment.failed', function (resp) {
    window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'failed', error: (resp.error && resp.error.description) || 'Payment failed' }));
  });
  rzp.open();
</script>
</body></html>`;

  const onMessage = (e: WebViewMessageEvent) => {
    try {
      const msg = JSON.parse(e.nativeEvent.data);
      if (msg.type === "success") {
        onSuccess({
          razorpay_payment_id: msg.razorpay_payment_id,
          razorpay_order_id: msg.razorpay_order_id,
          razorpay_signature: msg.razorpay_signature,
        });
      } else {
        onClose();
      }
    } catch {
      onClose();
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
        <View style={styles.header}>
          <Pressable testID="rzp-close" onPress={onClose} style={styles.close} hitSlop={12}>
            <Feather name="x" size={22} color="#FFF" />
          </Pressable>
          <Text style={styles.title}>Secure Checkout</Text>
          <View style={{ width: 40 }} />
        </View>
        <WebView
          testID="rzp-webview"
          originWhitelist={["*"]}
          source={{ html, baseUrl: "https://checkout.razorpay.com" }}
          javaScriptEnabled
          domStorageEnabled
          onMessage={onMessage}
          startInLoadingState
          style={{ flex: 1 }}
        />
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#111827" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  close: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  title: { color: "#FFF", fontSize: 16, fontWeight: "500" },
});
