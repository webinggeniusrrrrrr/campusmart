"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import SiteNav from "../components/SiteNav";
import {supabase} from "../../lib/supabase";
import {Eye,Heart,MessageCircle,Package,TrendingUp} from "lucide-react";
const money=n=>new Intl.NumberFormat("en-NG",{style:"currency",currency:"NGN",maximumFractionDigits:0}).format(Number(n||0)/100);
export default function SellerAnalytics(){
 const [loading,setLoading]=useState(true),[error,setError]=useState(""),[stats,setStats]=useState({views:0,weekViews:0,saves:0,enquiries:0,active:0,total:0,top:[]});
 useEffect(()=>{(async()=>{const {data:{user}}=await supabase.auth.getUser();if(!user){location.href="/login";return}
 const since=new Date(Date.now()-7*86400000).toISOString();
 const [products,views,saves,chats]=await Promise.all([
  supabase.from("products").select("id,title,price_kobo,status").eq("seller_id",user.id),
  supabase.from("product_views").select("product_id,viewed_at").gte("viewed_at",new Date(Date.now()-30*86400000).toISOString()),
  supabase.rpc("get_seller_listing_save_counts"),
  supabase.from("conversations").select("id,product_id,created_at").eq("seller_id",user.id)
 ]);
 if(products.error){setError(products.error.message);setLoading(false);return}
 const own=products.data||[],ids=new Set(own.map(p=>p.id)),ownViews=(views.data||[]).filter(v=>ids.has(v.product_id)),saveCounts=saves.data||[];
 const counts={};ownViews.forEach(v=>counts[v.product_id]=(counts[v.product_id]||0)+1);
 const top=[...own].map(p=>({...p,views:counts[p.id]||0})).sort((a,b)=>b.views-a.views).slice(0,5);
 setStats({views:ownViews.length,weekViews:ownViews.filter(v=>v.viewed_at>=since).length,saves:saveCounts.reduce((sum,s)=>sum+Number(s.save_count||0),0),enquiries:(chats.data||[]).length,active:own.filter(p=>p.status==="published").length,total:own.length,top});
 setLoading(false);
 })()},[]);
 return <><SiteNav/><main className="standalone page-wide"><div className="eyebrow">SELLER SPACE</div><h1>Seller <em>analytics.</em></h1><p className="profile-intro">See how students discover and interact with your listings. Listing views are recorded from product detail pages.</p>
 {loading?<div className="empty-state">Loading your analytics…</div>:error?<div className="form-message">{error}</div>:<>
 <div className="analytics-grid">
  <div className="analytics-card"><span><Eye size={14} style={{display:"inline",verticalAlign:"middle",marginRight:6}}/>Listing views · 30 days</span><strong>{stats.views.toLocaleString()}</strong></div>
  <div className="analytics-card"><span><TrendingUp size={14} style={{display:"inline",verticalAlign:"middle",marginRight:6}}/>Views · last 7 days</span><strong>{stats.weekViews.toLocaleString()}</strong></div>
  <div className="analytics-card"><span><Heart size={14} style={{display:"inline",verticalAlign:"middle",marginRight:6}}/>Saves</span><strong>{stats.saves.toLocaleString()}</strong></div>
  <div className="analytics-card"><span><MessageCircle size={14} style={{display:"inline",verticalAlign:"middle",marginRight:6}}/>Enquiries</span><strong>{stats.enquiries.toLocaleString()}</strong></div>
 </div>
 <div className="analytics-grid"><div className="analytics-card"><span><Package size={14} style={{display:"inline",verticalAlign:"middle",marginRight:6}}/>Active listings</span><strong>{stats.active}</strong></div><div className="analytics-card"><span>Total listings</span><strong>{stats.total}</strong></div></div>
 <section className="analytics-panel"><h3>Top listings by views</h3>{stats.top.length?<div className="analytics-list">{stats.top.map(p=><div className="analytics-list-row" key={p.id}><span>{p.title} · {money(p.price_kobo)}</span><b>{p.views} views</b></div>)}</div>:<div className="analytics-empty">You haven't published any listings yet. <Link className="text-link" href="/sell">Create a listing</Link>.</div>}</section>
 <p className="muted" style={{marginTop:14}}>Views are counted once per browser session per listing. Saves and enquiries reflect the records currently available in CampusMart.</p>
 </>}
 </main></>;
}