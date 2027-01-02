"use client";
import {useEffect,useState} from "react";
import {useRouter} from "next/navigation";
import SiteNav from "../components/SiteNav";
import {supabase} from "../../lib/supabase";

const blank={title:"",description:"",price:"",condition:"new",campus:"",category:""};

export default function Sell(){
  const router=useRouter();
  const [user,setUser]=useState(null);
  const [cats,setCats]=useState([]);
  const [schools,setSchools]=useState([]);
  const [busy,setBusy]=useState(false);
  const [msg,setMsg]=useState("");
  const [existing,setExisting]=useState(null);
  const [photos,setPhotos]=useState([]);
  const [form,setForm]=useState(blank);
  const [loading,setLoading]=useState(true);
  const [editId,setEditId]=useState("");

  useEffect(()=>{
    const params=new URLSearchParams(window.location.search);
    setEditId(params.get("edit")||"");
  },[]);

  useEffect(()=>{
    let active=true;
    async function initialise(){
      setLoading(true);
      const {data:{user:currentUser},error:authError}=await supabase.auth.getUser();
      if(authError||!currentUser){router.replace("/login");return}
      if(!active)return;
      setUser(currentUser);
      const [categoryResult,campusResult]=await Promise.all([
        supabase.from("categories").select("id,name").eq("is_active",true).order("sort_order"),
        supabase.from("campuses").select("id,name").eq("is_active",true)
      ]);
      if(!active)return;
      if(categoryResult.error)setMsg(categoryResult.error.message);
      if(campusResult.error)setMsg(campusResult.error.message);
      setCats(categoryResult.data||[]);
      setSchools(campusResult.data||[]);
      if(editId){
        const {data:product,error}=await supabase.from("products").select("*").eq("id",editId).eq("seller_id",currentUser.id).maybeSingle();
        if(!active)return;
        if(error||!product){setMsg(error?.message||"This listing could not be found or you do not have permission to edit it.");setLoading(false);return}
        setExisting(product);
        setForm({
          title:product.title||"",
          description:product.description||"",
          price:String((Number(product.price_kobo)||0)/100),
          condition:product.condition||"new",
          campus:product.campus_id||"",
          category:product.category_id||""
        });
        setPhotos(Array.isArray(product.image_urls)?product.image_urls:[]);
      }
      setLoading(false);
    }
    initialise();
    return()=>{active=false};
  },[editId,router]);

  function updateField(e){const {name,value}=e.target;setForm(current=>({...current,[name]:value}))}
  function removePhoto(url){setPhotos(current=>current.filter(item=>item!==url))}

  async function submit(e){
    e.preventDefault();
    if(!user)return;
    setBusy(true);setMsg("");
    try{
      const data=new FormData(e.currentTarget);
      const imageUrls=[...photos];
      const files=Array.from(data.getAll("photos")).filter(file=>file&&file.size>0);
      for(const file of files){
        const ext=(file.name.split(".").pop()||"jpg").toLowerCase();
        const path=user.id+"/"+crypto.randomUUID()+"."+ext;
        const upload=await supabase.storage.from("campusmart-products").upload(path,file,{upsert:false,contentType:file.type});
        if(upload.error)throw upload.error;
        imageUrls.push(supabase.storage.from("campusmart-products").getPublicUrl(path).data.publicUrl);
      }
      const payload={
        campus_id:form.campus,
        category_id:form.category,
        title:form.title.trim(),
        description:form.description.trim(),
        price_kobo:Math.round(Number(form.price)*100),
        condition:form.condition,
        image_urls:imageUrls,
        quantity_available:1
      };
      let result;
      if(existing){
        result=await supabase.from("products").update(payload).eq("id",existing.id).eq("seller_id",user.id).select("id").maybeSingle();
        if(!result.error&&!result.data)throw new Error("The listing was not updated. Check that you are signed in as its owner and try again.");
      }else{
        result=await supabase.from("products").insert({...payload,seller_id:user.id,status:"published"}).select("id").single();
      }
      if(result.error)throw result.error;
      router.push("/listings");
      router.refresh();
    }catch(error){
      setMsg(error?.message||"Something went wrong while saving your listing.");
      setBusy(false);
    }
  }

  return <><SiteNav/><main className="standalone"><div className="form-card wide">
    <div className="eyebrow">SELL ON CAMPUSMART</div>
    <h1>{existing?"Edit your listing.":"List an item."}</h1>
    <p>{existing?"Update the details below and save your changes.":"Share clear details and photos so students know what you are offering."}</p>
    {loading?<p>Loading listing details…</p>:<form id="listing-form" onSubmit={submit}>
      <label>Item name<input name="title" value={form.title} onChange={updateField} required maxLength="100" placeholder="e.g. Scientific calculator"/></label>
      <label>Description<textarea name="description" value={form.description} onChange={updateField} required maxLength="1500" placeholder="Describe the item honestly."/></label>
      <div className="form-two">
        <label>Price (₦)<input name="price" type="number" min="100" step="1" value={form.price} onChange={updateField} required/></label>
        <label>Condition<select name="condition" value={form.condition} onChange={updateField}><option value="new">New</option><option value="like_new">Like new</option><option value="good">Good</option><option value="fair">Fair</option></select></label>
      </div>
      <div className="form-two">
        <label>Category<select name="category" value={form.category} onChange={updateField} required><option value="">Choose a category</option>{cats.map(category=><option value={category.id} key={category.id}>{category.name}</option>)}</select></label>
        <label>Campus<select name="campus" value={form.campus} onChange={updateField} required><option value="">Choose a campus</option>{schools.map(school=><option value={school.id} key={school.id}>{school.name}</option>)}</select></label>
      </div>
      <label>Add product photos (you can select multiple)<input name="photos" type="file" accept="image/jpeg,image/png,image/webp" multiple/></label>
      {photos.length>0&&<div className="listing-photo-previews">{photos.map((url,index)=><div key={url}><img src={url} alt={"Product photo "+(index+1)}/><button type="button" onClick={()=>removePhoto(url)} aria-label="Remove photo">×</button></div>)}</div>}
      <button className="btn btn-dark auth-submit" disabled={busy}>{busy?"Saving…":existing?"Save changes":"Publish listing"}</button>
    </form>}
    {msg&&<p className="form-message">{msg}</p>}
    <p className="form-note">Only upload photos of the item. Do not include personal documents or private information.</p>
  </div></main></>
}
