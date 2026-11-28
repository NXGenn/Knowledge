import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { ScrollView, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, spacing } from "@/src/theme/tokens";

export default function LegalPage({ title, sections }: { title: string; sections: { heading: string; body: string }[] }) {
 const router=useRouter();
 return <SafeAreaView style={styles.safe} edges={["top"]}><View style={styles.header}><Pressable onPress={()=>router.back()} hitSlop={10}><Feather name="arrow-left" size={22} color={colors.onSurface}/></Pressable><Text style={styles.title}>{title}</Text></View><ScrollView contentContainerStyle={styles.content}>{sections.map((s,i)=><View key={i} style={styles.section}><Text style={styles.heading}>{s.heading}</Text><Text style={styles.body}>{s.body}</Text></View>)}</ScrollView></SafeAreaView>
}
const styles=StyleSheet.create({safe:{flex:1,backgroundColor:colors.surface},header:{flexDirection:"row",alignItems:"center",gap:spacing.md,padding:spacing.lg,borderBottomWidth:1,borderBottomColor:colors.border},title:{fontSize:20,fontWeight:"600",color:colors.onSurface},content:{padding:spacing.lg,paddingBottom:spacing["2xl"]},section:{marginBottom:spacing.xl},heading:{fontSize:16,fontWeight:"600",color:colors.onSurface,marginBottom:spacing.sm},body:{fontSize:14,lineHeight:22,color:colors.onSurfaceSecondary}});
});