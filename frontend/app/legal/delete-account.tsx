import LegalPage from "./_page";
import { useState } from "react";
import { Alert, Modal, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "@/src/lib/auth-context";
import { supabase } from "@/src/lib/supabase-client";
import { colors, spacing } from "@/src/theme/tokens";

export default function DeleteAccount(){
 const {session,signOut}=useAuth(); const router=useRouter(); const [open,setOpen]=useState(false); const [phrase,setPhrase]=useState(""); const [password,setPassword]=useState(""); const [busy,setBusy]=useState(false);
 const remove=async()=>{
  if(phrase.trim()!=="DELETE"||!password) return;
  if(!supabase||!session?.user.email){Alert.alert("Unavailable","Account deletion requires a connected account with an email address.");return;}
  setBusy(true);
  try{
   const {error:reauthError}=await supabase.auth.signInWithPassword({email:session.user.email,password});
   if(reauthError) throw new Error(`Password verification failed: ${reauthError.message}`);
   const {data,error}=await supabase.functions.invoke("delete-account",{body:{confirmation:"DELETE"}});
   if(error){ let detail=error.message; try{ const ctx=(error as any).context; if(ctx?.json){const payload=await ctx.json(); detail=payload?.error??payload?.message??detail;} }catch{} throw new Error(`Deletion function failed: ${detail}`); } if(data?.error) throw new Error(data.error);
   setOpen(false); await signOut(); Alert.alert("Account deleted","Your account deletion has been completed."); router.replace("/auth/login");
  }catch(e:any){Alert.alert("Deletion failed",e?.message??"Please contact support to request deletion.");}
  finally{setBusy(false);}
 };
 return <>
 <LegalPage title="Account deletion" sections={[
 {heading:"Delete your account",body:"You can permanently delete your Knowledge account from this page. Deletion removes your account and data associated with it, including profile and enrollment information, subject to the database's retention and cascade rules."},
 {heading:"Payments and records",body:"Payment records may be subject to legal, accounting or dispute-resolution retention requirements. The current deletion implementation follows the database deletion behavior; retention exceptions must be configured separately before production."},
 {heading:"Before you continue",body:"Account deletion is irreversible. You will lose access to purchased batches and account history. Confirm your intent in the deletion dialog."}]}/>
 <View style={styles.action}><Pressable style={styles.button} onPress={()=>setOpen(true)}><Text style={styles.buttonText}>Delete my account</Text></Pressable></View>
 <Modal visible={open} transparent animationType="fade" onRequestClose={()=>setOpen(false)}><View style={styles.backdrop}><View style={styles.modal}><Text style={styles.heading}>Permanently delete account?</Text><Text style={styles.body}>Verify your password and type DELETE to confirm. This cannot be undone.</Text><TextInput value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" placeholder="Account password" style={styles.input}/><TextInput value={phrase} onChangeText={setPhrase} autoCapitalize="characters" placeholder="Type DELETE" style={styles.input}/><Pressable disabled={phrase.trim()!=="DELETE"||!password||busy} onPress={remove} style={[styles.button,(phrase.trim()!=="DELETE"||!password||busy)&&styles.disabled]}><Text style={styles.buttonText}>{busy?"Deleting…":"Confirm deletion"}</Text></Pressable><Pressable onPress={()=>setOpen(false)} style={styles.cancel}><Text style={styles.cancelText}>Cancel</Text></Pressable></View></View></Modal>
 </>;
}
const styles=StyleSheet.create({action:{padding:spacing.lg},button:{backgroundColor:colors.error,padding:spacing.md,borderRadius:12,alignItems:"center"},buttonText:{color:"#000000",fontWeight:"700"},disabled:{opacity:.45},backdrop:{flex:1,backgroundColor:"rgba(0,0,0,.55)",justifyContent:"center",padding:24},modal:{backgroundColor:colors.surface,padding:20,borderRadius:18,gap:14},heading:{fontSize:18,fontWeight:"700",color:colors.onSurface},body:{fontSize:14,color:colors.onSurfaceSecondary,lineHeight:21},input:{borderWidth:1,borderColor:colors.border,borderRadius:10,padding:12,color:colors.onSurface},cancel:{alignItems:"center",padding:10},cancelText:{color:colors.onSurfaceSecondary,fontWeight:"600"}});
