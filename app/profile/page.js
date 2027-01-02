"use client";
import {useEffect,useState} from "react";
import SiteNav from "../components/SiteNav";
import {supabase} from "../../lib/supabase";
import {Store,Upload,UserRound,Mail,LockKeyhole,Phone,Image as ImageIcon} from "lucide-react";

const LOGO_BUCKET="campusmart-store-logos";
const PROFILE_BUCKET="campusmart-products";

export default function Profile(){
  const [user,setUser]=useState(null);
  const [p,setP]=useState({});
  const [schools,setSchools]=useState([]);
  const [msg,setMsg]=useState("");
  const [busy,setBusy]=useState("");
  const [logoPreview,setLogoPreview]=useState("");
  const [avatarPreview,setAvatarPreview]=useState("");

  useEffect(()=>{
    let active=true;
    (async()=>{
      const {data,error}=await supabase.auth.getUser();
      if(error||!data.user){location.href="/login";return;}
      if(!active)return;
      setUser(data.user);
      const [pr,sc]=await Promise.all([
        supabase.from("profiles").select("full_name,phone,campus_id,avatar_url,store_name,store_logo_url,bio,store_status").eq("id",data.user.id).maybeSingle(),
        supabase.from("campuses").select("id,name").eq("is_active",true)
      ]);
      if(!active)return;
      setP(pr.data||{});
      setLogoPreview(pr.data?.store_logo_url||"");
      setAvatarPreview(pr.data?.avatar_url||"");
      setSchools(sc.data||[]);
    })();
    return()=>{active=false};
  },[]);

  async function savePersonal(e){
    e.preventDefault();setBusy("profile");setMsg("");
    const f=new FormData(e.currentTarget);
    const {error}=await supabase.from("profiles").update({
      full_name:f.get("name"),phone:f.get("phone")||null,campus_id:f.get("campus")||null
    }).eq("id",user.id);
    setMsg(error?.message||"Your personal details have been saved.");
    setBusy("");
  }

  async function saveStore(e){
    e.preventDefault();setBusy("store");setMsg("");
    const f=new FormData(e.currentTarget);
    const {error}=await supabase.from("profiles").update({
      store_name:f.get("store_name")||null,bio:f.get("bio")||null,store_status:f.get("store_status")||"available"
    }).eq("id",user.id);
    setMsg(error?.message||"Your storefront details have been saved.");
    setBusy("");
  }

  async function uploadImage(file,kind){
    if(!file||!user)return;
    if(!["image/jpeg","image/png","image/webp"].includes(file.type)){setMsg("Please choose a JPG, PNG or WebP image.");return;}
    if(file.size>2*1024*1024){setMsg("Image must be 2 MB or smaller.");return;}
    setBusy(kind);setMsg("");
    const bucket=kind==="logo"?LOGO_BUCKET:PROFILE_BUCKET;
    const ext=file.name.split(".").pop()?.toLowerCase()||"jpg";
    const path=user.id+"/"+kind+"-"+Date.now()+"."+ext;
    const {error:uploadError}=await supabase.storage.from(bucket).upload(path,file,{contentType:file.type,upsert:false,cacheControl:"3600"});
    if(uploadError){setMsg(uploadError.message);setBusy("");return;}
    const {data}=supabase.storage.from(bucket).getPublicUrl(path);
    const field=kind==="logo"?"store_logo_url":"avatar_url";
    const {error}=await supabase.from("profiles").update({[field]:data.publicUrl}).eq("id",user.id);
    if(error){setMsg(error.message);setBusy("");return;}
    if(kind==="logo")setLogoPreview(data.publicUrl);else setAvatarPreview(data.publicUrl);
    setP(v=>({...v,[field]:data.publicUrl}));
    setMsg(kind==="logo"?"Store logo uploaded successfully.":"Profile photo updated successfully.");
    setBusy("");
  }

  async function changeEmail(e){
    e.preventDefault();setBusy("email");setMsg("");
    const email=new FormData(e.currentTarget).get("email");
    if(!email||email===user.email){setMsg("Enter a different email address.");setBusy("");return;}
    const {error}=await supabase.auth.updateUser({email},{emailRedirectTo:window.location.origin+"/profile"});
    setMsg(error?.message||"Confirmation instructions have been sent. Check your inbox (and your current email if requested) to finish changing your email.");
    setBusy("");
  }

  async function changePassword(e){
    e.preventDefault();const form=e.currentTarget;setBusy("password");setMsg("");
    const f=new FormData(e.currentTarget);
    const current=f.get("current_password"),next=f.get("new_password"),confirm=f.get("confirm_password");
    if(next.length<8){setMsg("Use at least 8 characters for your new password.");setBusy("");return;}
    if(next!==confirm){setMsg("The new passwords do not match.");setBusy("");return;}
    if(user.email){
      const {error:verifyError}=await supabase.auth.signInWithPassword({email:user.email,password:current});
      if(verifyError){setMsg("Current password is incorrect. If you signed in with Google, use the password-reset option instead.");setBusy("");return;}
    }
    const {error}=await supabase.auth.updateUser({password:next});
    setMsg(error?.message||"Your password has been updated.");
    setBusy("");
    if(!error)form.reset();
  }

  async function sendReset(){
    if(!user?.email)return;
    setBusy("reset");setMsg("");
    const {error}=await supabase.auth.resetPasswordForEmail(user.email,{redirectTo:window.location.origin+"/profile"});
    setMsg(error?.message||"Password reset instructions have been sent to your email.");
    setBusy("");
  }

  if(!user)return <><SiteNav/><main className="standalone"><div className="form-card">Loading account settings…</div></main></>;
  return <>
    <SiteNav/>
    <main className="standalone profile-settings">
      <div className="eyebrow">ACCOUNT SETTINGS</div>
      <h1>My <em>profile.</em></h1>
      <p className="profile-intro">Manage your personal details, storefront identity and account security.</p>

      <section className="settings-card">
        <div className="settings-card-head"><UserRound size={19}/><div><h2>Personal information</h2><p>Update how you appear to other CampusMart users.</p></div></div>
        <div className="profile-image-row">
          <div className="profile-image-preview">{avatarPreview?<img src={avatarPreview} alt="Profile"/>:<UserRound size={27}/>}</div>
          <div className="profile-image-copy"><b>Profile photo</b><span>JPG, PNG or WebP · up to 2 MB</span><label className="btn btn-outline upload-control"><Upload size={14}/> {busy==="avatar"?"Uploading…":"Upload photo"}<input type="file" accept="image/png,image/jpeg,image/webp" disabled={!!busy} onChange={e=>uploadImage(e.target.files?.[0],"avatar")}/></label></div>
        </div>
        <form onSubmit={savePersonal} className="settings-form">
          <label>Display name<input name="name" defaultValue={p.full_name||""} required maxLength="100"/></label>
          <label>Phone number<input name="phone" type="tel" defaultValue={p.phone||""} placeholder="Your contact number"/></label>
          <label>Campus<select name="campus" defaultValue={p.campus_id||""}><option value="">Choose campus</option>{schools.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
          <button className="btn btn-dark" disabled={!!busy}>{busy==="profile"?"Saving…":"Save personal details"}</button>
        </form>
      </section>

      <section className="settings-card">
        <div className="settings-card-head"><Store size={19}/><div><h2>Storefront branding</h2><p>Give your seller page its own identity.</p></div></div>
        <div className="store-logo-row">
          <div className="store-logo-preview">{logoPreview?<img src={logoPreview} alt="Store logo"/>:<ImageIcon size={28}/>}</div>
          <div className="profile-image-copy"><b>Store logo</b><span>Square images work best · JPG, PNG or WebP · up to 2 MB</span><label className="btn btn-outline upload-control"><Upload size={14}/>{busy==="logo"?"Uploading…":logoPreview?"Change store logo":"Upload store logo"}<input type="file" accept="image/png,image/jpeg,image/webp" disabled={!!busy} onChange={e=>uploadImage(e.target.files?.[0],"logo")}/></label></div>
        </div>
        <form onSubmit={saveStore} className="settings-form">
          <label>Store name<input name="store_name" defaultValue={p.store_name||""} maxLength="80" placeholder="Your shop or brand name"/></label>
          <label>Store availability<select name="store_status" defaultValue={p.store_status||"available"}><option value="available">Available — accepting enquiries</option><option value="busy">Busy — replies may be delayed</option><option value="away">Away — temporarily unavailable</option></select></label>
          <label>Store bio<textarea name="bio" defaultValue={p.bio||""} maxLength="500" placeholder="Tell students about your store."/></label>
          <button className="btn btn-dark" disabled={!!busy}>{busy==="store"?"Saving…":"Save storefront details"}</button>
        </form>
      </section>

      <section className="settings-card">
        <div className="settings-card-head"><Mail size={19}/><div><h2>Email address</h2><p>Changing your email requires confirmation before it takes effect.</p></div></div>
        <div className="current-email"><span>Current email</span><b>{user.email}</b></div>
        <form onSubmit={changeEmail} className="settings-form">
          <label>New email address<input name="email" type="email" required placeholder="Enter your new email"/></label>
          <button className="btn btn-dark" disabled={!!busy}>{busy==="email"?"Sending…":"Send email change request"}</button>
        </form>
      </section>

      <section className="settings-card">
        <div className="settings-card-head"><LockKeyhole size={19}/><div><h2>Password & security</h2><p>Use a strong password you don't reuse on other sites.</p></div></div>
        <form onSubmit={changePassword} className="settings-form">
          <label>Current password<input name="current_password" type="password" autoComplete="current-password" required/></label>
          <label>New password<input name="new_password" type="password" autoComplete="new-password" minLength="8" required/></label>
          <label>Confirm new password<input name="confirm_password" type="password" autoComplete="new-password" minLength="8" required/></label>
          <button className="btn btn-dark" disabled={!!busy}>{busy==="password"?"Updating…":"Update password"}</button>
        </form>
        <button className="text-link reset-password" onClick={sendReset} disabled={!!busy}>{busy==="reset"?"Sending…":"Forgot your current password? Email me a reset link."}</button>
      </section>
      {msg&&<p className="form-message settings-message" role="status">{msg}</p>}
    </main>
  </>;
}
