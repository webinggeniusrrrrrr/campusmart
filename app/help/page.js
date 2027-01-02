"use client";
import {useMemo,useState} from "react";
import Link from "next/link";
import SiteNav from "../components/SiteNav";
import {Search,ShoppingBag,Store,MessageCircle,ShieldCheck,UserRound,ChevronDown,Mail,ArrowRight,LifeBuoy} from "lucide-react";

const articles=[
 {category:"Buying",q:"How do I find an item?",a:"Open the Marketplace, browse the categories or use the search bar. Select View listing to see the full details and contact the seller through CampusMart Inbox if you are interested."},
 {category:"Buying",q:"How do I contact a seller?",a:"Open the product listing and use its contact or message seller option. Your conversation will appear in Inbox, where you can continue chatting."},
 {category:"Buying",q:"How do I save a listing?",a:"Use the save icon on a product card or listing page. You can find saved products later from Saved items in the menu."},
 {category:"Selling",q:"How do I create a listing?",a:"Sign in, open Sell or the listing creation option, add clear product details and photos, then publish your listing."},
 {category:"Selling",q:"Can I edit or remove my listing?",a:"Open My listings. Choose Edit to update the details, or delete a listing when the item is no longer available. You can also use the available listing status controls."},
 {category:"Selling",q:"What does store availability mean?",a:"Your storefront can show Available, Busy or Away. Update this from your profile/storefront settings so visitors know whether you are currently available."},
 {category:"Account",q:"How do I change my profile details?",a:"Open My profile to update your personal information and storefront details. Some account changes may require confirmation."},
 {category:"Account",q:"I cannot sign in. What should I do?",a:"Check that you are using the email address registered to your account. If needed, use the password reset option on the login page and follow the email instructions."},
 {category:"Safety",q:"How can I stay safe when buying?",a:"Check listing details carefully, ask questions in CampusMart Inbox, and use good judgement before meeting anyone. Meet in a public campus-approved place, tell someone you trust, and do not share passwords, verification codes or sensitive account information."},
 {category:"Safety",q:"What should I do if a listing or user seems suspicious?",a:"Do not share personal or account information. Stop the conversation and use the reporting option if it is available, or contact the support team with the listing link and a short explanation."},
 {category:"Safety",q:"Does CampusMart guarantee a product or seller?",a:"CampusMart helps students discover listings and communicate. Always review the details and make your own checks before deciding to proceed."}
];
const categories=["All topics","Buying","Selling","Account","Safety"];
const icons={Buying:ShoppingBag,Selling:Store,Account:UserRound,Safety:ShieldCheck};
export default function HelpCentre(){
 const [query,setQuery]=useState(""),[category,setCategory]=useState("All topics");
 const filtered=useMemo(()=>articles.filter(x=>(category==="All topics"||x.category===category)&&(!query|| (x.q+" "+x.a).toLowerCase().includes(query.toLowerCase()))),[query,category]);
 return <><SiteNav/><main className="standalone page-wide help-page">
  <section className="help-hero"><div className="help-hero-copy"><span className="eyebrow"><LifeBuoy size={14}/> CAMPUSMART SUPPORT</span><h1>How can we <em>help?</em></h1><p>Find quick answers about buying, selling and managing your CampusMart account.</p><label className="help-search"><Search size={19}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search help articles..."/>{query&&<button type="button" onClick={()=>setQuery("")}>Clear</button>}</label></div><div className="help-hero-art"><div className="help-art-card"><LifeBuoy size={38}/><span>We're here to help</span><small>CampusMart Help Centre</small></div></div></section>
  <section className="help-content"><aside className="help-categories"><h2>Help topics</h2>{categories.map(c=>{const Icon=icons[c];return <button key={c} className={category===c?"active":""} onClick={()=>setCategory(c)}>{Icon&&<Icon size={16}/ >}{c}<ArrowRight size={14}/></button>})}</aside><div className="help-questions"><div className="help-section-heading"><div><span className="eyebrow">QUICK ANSWERS</span><h2>{category==="All topics"?"Frequently asked questions":category+" help"}</h2></div><span>{filtered.length} articles</span></div>{filtered.length?filtered.map((item,i)=><details className="help-faq" key={item.q} open={!!query}><summary><span>{item.q}</span><ChevronDown size={18}/></summary><p>{item.a}</p></details>):<div className="help-no-results"><Search size={24}/><b>No matching articles</b><span>Try a different search or choose another topic.</span></div>}</div></section>
  <section className="help-contact"><div className="help-contact-icon"><MessageCircle size={23}/></div><div><span className="eyebrow">NEED MORE HELP?</span><h2>Still have a question?</h2><p>Reach the CampusMart support team and include as much detail as you can.</p></div><div className="help-contact-actions"><Link className="btn btn-dark" href="/inbox">Open inbox <ArrowRight size={15}/></Link><a className="btn btn-outline" href="mailto:erocoretechnologies@gmail.com?subject=CampusMart%20Support"><Mail size={15}/> Email support</a></div></section>
 </main></>;
}
