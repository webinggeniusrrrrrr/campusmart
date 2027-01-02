"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import SiteNav from "../components/SiteNav";
import {supabase} from "../../lib/supabase";
import {Eye,EyeOff,Mail,Lock,UserRound} from "lucide-react";

export default function Login(){
 const [mode,setMode]=useState("signup"),[busy,setBusy]=useState(false),[msg,setMsg]=useState(""),[error,setError]=useState(false),[showPassword,setShowPassword]=useState(false),[cooldown,setCooldown]=useState(0);
 const router=useRouter();
 function notice(text,isError=false){setMsg(text);setError(isError)}
 async function submit(e){
  e.preventDefault();if(busy)return;setBusy(true);notice("");
  const f=new FormData(e.currentTarget),email=String(f.get("email")||"").trim().toLowerCase(),password=String(f.get("password")||""),name=String(f.get("name")||"").trim();
  try{
   if(mode==="signup"){
    const last=Number(localStorage.getItem("cm_verify_sent_"+email)||0),remaining=Math.ceil((last+60000-Date.now())/1000);
    if(remaining>0){notice("A verification email was requested recently. Please wait "+remaining+" seconds before trying again.",true);return}
    const {data,error}=await supabase.auth.signUp({email,password,options:{data:{full_name:name}}});
    if(error)throw error;
    localStorage.setItem("cm_verify_sent_"+email,String(Date.now()));
    setCooldown(60);const until=Date.now()+60000;const timer=setInterval(()=>{const left=Math.ceil((until-Date.now())/1000);setCooldown(Math.max(0,left));if(left<=0)clearInterval(timer)},500);
    notice("If this email is eligible for a new account, a verification message will be sent. Check your inbox and spam folder. Each email address can have only one CampusMart account.");
   }else{
    const {error}=await supabase.auth.signInWithPassword({email,password});if(error)throw error;router.push("/dashboard");
   }
  }catch(err){notice(err?.message||"Something went wrong. Please try again.",true)}
  finally{setBusy(false)}
 }
 async function resend(){
  const f=document.getElementById("campusmart-auth-form"),email=String(new FormData(f).get("email")||"").trim().toLowerCase();
  if(!email){notice("Enter your email address first.",true);return}
  const last=Number(localStorage.getItem("cm_verify_sent_"+email)||0),remaining=Math.ceil((last+60000-Date.now())/1000);
  if(remaining>0){notice("Please wait "+remaining+" seconds before requesting another verification email.",true);return}
  setBusy(true);notice("");
  try{const {error}=await supabase.auth.resend({type:"signup",email});if(error)throw error;localStorage.setItem("cm_verify_sent_"+email,String(Date.now()));setCooldown(60);notice("If this address has a pending account, a verification email will be sent. Check your inbox and spam folder.");}
  catch(err){notice(err?.message||"Unable to request verification right now.",true)}
  finally{setBusy(false)}
 }
 async function resetPassword(){
  const f=document.getElementById("campusmart-auth-form"),email=String(new FormData(f).get("email")||"").trim().toLowerCase();
  if(!email){notice("Enter your email address first.",true);return}
  setBusy(true);notice("");
  const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:window.location.origin+"/profile"});
  setBusy(false);notice(error?error.message:"If an account exists for that address, a password reset email will be sent.");
 }
 return <><SiteNav/><main className="standalone"><div className="form-card"><div className="eyebrow">WELCOME TO CAMPUSMART</div><h1>{mode==="signup"?"Join your campus market.":"Welcome back."}</h1><p>Create one account to buy and sell around your campus.</p><div className="switch-row"><button type="button" className={mode==="signup"?"active":""} onClick={()=>{setMode("signup");notice("")}}>Create account</button><button type="button" className={mode==="login"?"active":""} onClick={()=>{setMode("login");notice("")}}>Log in</button></div><form id="campusmart-auth-form" onSubmit={submit}>{mode==="signup"&&<label><span>Full name</span><div className="auth-field"><UserRound size={16}/><input name="name" autoComplete="name" required maxLength="80" placeholder="Your name"/></div></label>}<label><span>Email address</span><div className="auth-field"><Mail size={16}/><input name="email" type="email" autoComplete="email" required placeholder="you@example.com"/></div></label><label><span>Password</span><div className="auth-field"><Lock size={16}/><input name="password" type={showPassword?"text":"password"} autoComplete={mode==="signup"?"new-password":"current-password"} minLength="8" required placeholder="At least 8 characters"/><button type="button" className="password-visibility" aria-label={showPassword?"Hide password":"Show password"} onClick={()=>setShowPassword(v=>!v)}>{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></div></label><button className="btn btn-dark auth-submit" disabled={busy}>{busy?"Please wait…":mode==="signup"?"Create account":"Log in"}</button></form>{mode==="login"?<button type="button" className="auth-text-action" disabled={busy} onClick={resetPassword}>Forgot password?</button>:<button type="button" className="auth-text-action" disabled={busy||cooldown>0} onClick={resend}>{cooldown>0?"Wait "+cooldown+"s to request another email":"Resend verification email"}</button>}{msg&&<p className={"form-message "+(error?"auth-error":"")}>{msg}</p>}</div></main></>
}
