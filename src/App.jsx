import { useState, useRef, useEffect } from "react";

// ── LocalStorage ──────────────────────────────────────────────────
const LS = {
  get: (k, fb) => {
    try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; }
    catch { return fb; }
  },
  set: (k, v) => {
    try {
      localStorage.setItem(k, JSON.stringify(v));
      return true;
    } catch(e) {
      // 容量オーバーの場合、画像データを除いて再試行
      if(e.name === 'QuotaExceededError') {
        try {
          const stripped = JSON.stringify(v, (key, val) => key === 'image' ? null : val);
          localStorage.setItem(k, stripped);
          console.warn('LS: 画像データを除いて保存しました');
        } catch(e2) { console.error('LS保存失敗:', e2); }
      }
    }
  },
  // 画像を別キーに保存（容量節約）
  setImage: (itemId, base64) => {
    try { localStorage.setItem(`reg_img_${itemId}`, base64); return true; }
    catch { console.warn('画像保存失敗（容量不足）'); return false; }
  },
  getImage: (itemId) => {
    try { return localStorage.getItem(`reg_img_${itemId}`); }
    catch { return null; }
  },
  removeImage: (itemId) => {
    try { localStorage.removeItem(`reg_img_${itemId}`); } catch {}
  },
};

// ── Defaults ──────────────────────────────────────────────────────
const DEFAULT_ITEMS = [
  { id:"i1", name:"FACE T", price:4500, emoji:"👕", category:"", image:null, stock:null,
    variants:[{ id:"v1", label:"サイズ", required:true, options:[
      {id:"o1",name:"M",priceAdj:0,stock:0},
      {id:"o2",name:"L",priceAdj:0,stock:0},
      {id:"o3",name:"XL",priceAdj:0,stock:0},
    ]}] },
  { id:"i2", name:"FACE ロンT", price:5500, emoji:"👕", category:"", image:null, stock:null,
    variants:[{ id:"v2", label:"サイズ", required:true, options:[
      {id:"o4",name:"L",priceAdj:0,stock:0},
      {id:"o5",name:"XL",priceAdj:0,stock:0},
    ]}] },
  { id:"i3", name:"FACE BABY SUIT", price:3000, emoji:"👶", category:"", image:null, stock:1, variants:[] },
  { id:"i4", name:"IKAROS T", price:4500, emoji:"👕", category:"", image:null, stock:null,
    variants:[{ id:"v3", label:"サイズ", required:true, options:[
      {id:"o6",name:"M",priceAdj:0,stock:2},
      {id:"o7",name:"L",priceAdj:0,stock:2},
      {id:"o8",name:"XL",priceAdj:0,stock:2},
    ]}] },
  { id:"i5", name:"IKAROS ロンT", price:5500, emoji:"👕", category:"", image:null, stock:null,
    variants:[{ id:"v4", label:"サイズ", required:true, options:[
      {id:"o9",name:"L",priceAdj:0,stock:3},
      {id:"o10",name:"XL",priceAdj:0,stock:3},
    ]}] },
  { id:"i6", name:"BOX LOGO", price:3000, emoji:"📦", category:"", image:null, stock:null,
    variants:[{ id:"v5", label:"カラー/サイズ", required:true, options:[
      {id:"o11",name:"黒-M",priceAdj:0,stock:1},
      {id:"o12",name:"茶-M",priceAdj:0,stock:2},
      {id:"o13",name:"茶-L",priceAdj:0,stock:1},
      {id:"o14",name:"茶-XL",priceAdj:0,stock:2},
      {id:"o15",name:"白-M",priceAdj:0,stock:0},
      {id:"o16",name:"白-XL",priceAdj:0,stock:0},
    ]}] },
  { id:"i7", name:"MIRROR'S T", price:4000, emoji:"👕", category:"", image:null, stock:null,
    variants:[{ id:"v6", label:"サイズ", required:true, options:[
      {id:"o17",name:"M",priceAdj:0,stock:0},
      {id:"o18",name:"L",priceAdj:0,stock:0},
      {id:"o19",name:"XL",priceAdj:0,stock:0},
    ]}] },
  { id:"i8", name:"CAP", price:3500, emoji:"🧢", category:"", image:null, stock:2, variants:[] },
  { id:"i9", name:"KIDCORE TEE", price:4500, emoji:"👕", category:"", image:null, stock:null,
    variants:[{ id:"v7", label:"カラー/サイズ", required:true, options:[
      {id:"o20",name:"白-M",priceAdj:0,stock:0},
      {id:"o21",name:"白-L",priceAdj:0,stock:3},
      {id:"o22",name:"白-XL",priceAdj:0,stock:2},
      {id:"o23",name:"黒-M",priceAdj:0,stock:0},
      {id:"o24",name:"黒-L",priceAdj:0,stock:2},
      {id:"o25",name:"黒-XL",priceAdj:0,stock:2},
    ]}] },
  { id:"i10", name:"ステッカー", price:500, emoji:"🏷️", category:"", image:null, stock:22, variants:[] },
  { id:"i11", name:"アクキー", price:500, emoji:"🔑", category:"", image:null, stock:0, variants:[] },
  { id:"i12", name:"loveisover!", price:2750, emoji:"💿", category:"", image:null, stock:46, variants:[] },
  { id:"i13", name:"ライナーノーツ", price:1200, emoji:"📓", category:"", image:null, stock:9, variants:[] },
  { id:"i14", name:"total feedback", price:2000, emoji:"💿", category:"", image:null, stock:5, variants:[] },
  { id:"i15", name:"KIDCORE", price:3000, emoji:"💿", category:"", image:null, stock:37, variants:[] },
  { id:"i16", name:"LP loveisover!", price:6600, emoji:"💿", category:"", image:null, stock:0, variants:[] },
  { id:"i17", name:"カセット", price:2000, emoji:"📼", category:"", image:null, stock:3, variants:[] },
];
const DEFAULT_PAYMENTS = [
  { id:"p1", name:"現金", icon:"💴" },
  { id:"p2", name:"クレジット", icon:"💳" },
  { id:"p3", name:"PayPay", icon:"📱" },
  { id:"p4", name:"交通系IC", icon:"🚃" },
];

// ── Utils ─────────────────────────────────────────────────────────
const uid = () => Math.random().toString(36).slice(2,9);
const fmt = n => `¥${Number(n).toLocaleString("ja-JP")}`;
const today = () => new Date().toLocaleDateString("ja-JP");
const toBase64 = file => new Promise(res => { const r = new FileReader(); r.onload = e => res(e.target.result); r.readAsDataURL(file); });

// ── Design tokens ─────────────────────────────────────────────────
const C = {
  bg:       "#fff5f8",
  bgCard:   "#ffffff",
  bgSoft:   "#fff0f5",
  pink:     "#ff6b9d",
  pinkL:    "#ffb3ce",
  pinkLL:   "#ffe4ef",
  pinkGrad: "linear-gradient(135deg, #ff6b9d 0%, #ff9ec5 100%)",
  lavender: "#c8a8f0",
  lavGrad:  "linear-gradient(135deg, #c8a8f0 0%, #e0c8ff 100%)",
  mint:     "#7dd4c0",
  yellow:   "#ffd97d",
  text:     "#3a2040",
  textSub:  "#b08aab",
  textMid:  "#7a5070",
  border:   "#f5d0e0",
  shadow:   "0 4px 24px rgba(255,107,157,.13)",
  shadowSm: "0 2px 12px rgba(255,107,157,.10)",
};

// ── Base btn ──────────────────────────────────────────────────────
const B = { cursor:"pointer", border:"none", display:"flex", alignItems:"center", justifyContent:"center", transition:"all .15s ease", outline:"none", fontFamily:"inherit" };

// ── Icons ─────────────────────────────────────────────────────────
const Ic = {
  Plus:    ()=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  Minus:   ()=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  Trash:   ()=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>,
  Edit:    ()=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>,
  Check:   ()=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>,
  X:       ()=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  Cart:    ()=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>,
  Gear:    ()=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>,
  Back:    ()=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="15 18 9 12 15 6"/></svg>,
  Chart:   ()=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/><line x1="2" y1="20" x2="22" y2="20"/></svg>,
  Box:     ()=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>,
  Img:     ()=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>,
  Star:    ()=><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>,
};

// ── CSS global ────────────────────────────────────────────────────
const GLOBAL_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&family=Pacifico&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #fff5f8; }
  ::-webkit-scrollbar { width: 3px; background: transparent; }
  ::-webkit-scrollbar-thumb { background: #f5c0d5; border-radius: 99px; }
  input[type=number]::-webkit-inner-spin-button { -webkit-appearance: none; }
  input[type=date] { color-scheme: light; }

  @keyframes floatUp { from { opacity:0; transform:translateY(10px) scale(.97); } to { opacity:1; transform:none; } }
  @keyframes popIn   { 0% { transform:scale(0) rotate(-10deg); opacity:0; } 70% { transform:scale(1.1); } 100% { transform:scale(1); opacity:1; } }
  @keyframes shimmer { 0%,100% { opacity:.6; } 50% { opacity:1; } }
  @keyframes heartbeat { 0%,100%{transform:scale(1)} 50%{transform:scale(1.12)} }
  @keyframes sparkle { 0%{transform:scale(0) rotate(0deg);opacity:1} 100%{transform:scale(1.5) rotate(180deg);opacity:0} }
  @keyframes slideUp { from{transform:translateY(100%);opacity:0} to{transform:none;opacity:1} }

  .icard { animation: floatUp .22s ease both; transition: transform .12s, box-shadow .12s; }
  .icard:active { transform: scale(.93); }
  .pill-btn:active { transform: scale(.94); }
`;

// ── Modal ─────────────────────────────────────────────────────────
function Modal({ title, onClose, children, wide }) {
  return (
    <div style={{position:"fixed",inset:0,background:"rgba(58,32,64,.35)",backdropFilter:"blur(12px)",zIndex:200,display:"flex",alignItems:"flex-end",justifyContent:"center",padding:"0"}}>
      <div style={{background:"#fff",borderRadius:"2rem 2rem 0 0",padding:"1.5rem",width:"100%",maxWidth:wide?580:480,maxHeight:"88vh",overflowY:"auto",boxShadow:"0 -8px 40px rgba(255,107,157,.18)",animation:"slideUp .3s cubic-bezier(.2,1,.4,1)"}}>
        {/* 드래그 핸들 */}
        <div style={{width:40,height:4,background:C.border,borderRadius:99,margin:"0 auto 1.25rem",flexShrink:0}}/>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"1.25rem"}}>
          <h2 style={{color:C.text,fontFamily:"'Nunito',sans-serif",fontSize:"1.1rem",fontWeight:800}}>{title}</h2>
          <button onClick={onClose} style={{...B,background:C.pinkLL,color:C.pink,width:30,height:30,borderRadius:"50%",fontSize:"1rem"}}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ── shared input style ────────────────────────────────────────────
const inp = {
  width:"100%", background:C.bgSoft, border:`1.5px solid ${C.border}`,
  borderRadius:".75rem", color:C.text, padding:".6rem .9rem",
  fontSize:".9rem", fontFamily:"'Nunito',sans-serif", boxSizing:"border-box",
  outline:"none",
};
const lbl = { color:C.textSub, fontSize:".75rem", marginBottom:4, display:"block", fontWeight:700, letterSpacing:".04em" };

// ── Variant Modal (POS) ───────────────────────────────────────────
function VariantModal({ item, onConfirm, onClose }) {
  const [selected, setSelected] = useState({});
  const allRequired = item.variants.filter(v=>v.required).every(v=>selected[v.id]);
  const priceAdj = Object.values(selected).reduce((s,o)=>s+(o.priceAdj||0),0);

  return (
    <Modal title={`${item.emoji} ${item.name}`} onClose={onClose}>
      <div style={{display:"flex",flexDirection:"column",gap:"1rem"}}>
        {item.variants.map(v=>(
          <div key={v.id}>
            <div style={lbl}>{v.label}{v.required&&<span style={{color:C.pink,marginLeft:4}}>✦ 必須</span>}</div>
            <div style={{display:"flex",flexWrap:"wrap",gap:".4rem"}}>
              {v.options.map(o=>{
                const sel = selected[v.id]?.id===o.id;
                const soldOut = o.stock !== null && o.stock !== undefined && o.stock === 0;
                return (
                  <button key={o.id} className="pill-btn" onClick={()=>{ if(soldOut) return; setSelected(p=>({...p,[v.id]:o})); }}
                    disabled={soldOut}
                    style={{...B, padding:".45rem 1rem", borderRadius:"2rem", fontSize:".85rem", fontWeight:700,
                      background: soldOut ? "#f0e8ec" : sel ? C.pinkGrad : C.bgSoft,
                      color: soldOut ? C.textSub : sel ? "#fff" : C.textMid,
                      border: sel ? "none" : `1.5px solid ${C.border}`,
                      boxShadow: sel ? "0 3px 12px rgba(255,107,157,.35)" : "none",
                      opacity: soldOut ? .5 : 1, cursor: soldOut ? "not-allowed" : "pointer",
                    }}>
                    {o.name}
                    {o.priceAdj!==0&&<span style={{marginLeft:4,opacity:.8}}>{o.priceAdj>0?"+":""}{fmt(o.priceAdj)}</span>}
                    {soldOut && <span style={{marginLeft:4,fontSize:".7rem"}}>売切</span>}
                    {!soldOut && o.stock!==null && o.stock!==undefined && o.stock<=3 && <span style={{marginLeft:4,fontSize:".7rem",color:sel?"rgba(255,255,255,.8)":"#e8a020"}}>残{o.stock}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        <div style={{background:C.pinkLL,borderRadius:"1rem",padding:".85rem 1rem",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <span style={{color:C.textMid,fontSize:".85rem",fontWeight:700}}>合計</span>
          <span style={{color:C.pink,fontSize:"1.25rem",fontWeight:900,fontFamily:"'Nunito',sans-serif"}}>{fmt(item.price+priceAdj)}</span>
        </div>

        <button className="pill-btn" onClick={()=>{ if(!allRequired) return; onConfirm(item,selected,item.price+priceAdj); onClose(); }}
          disabled={!allRequired}
          style={{...B,width:"100%",background:allRequired?C.pinkGrad:"#f0e0e8",color:allRequired?"#fff":C.textSub,
            borderRadius:"1.5rem",padding:".8rem",fontSize:"1rem",fontWeight:800,
            boxShadow:allRequired?"0 4px 16px rgba(255,107,157,.4)":"none"}}>
          🛍️ カートに追加
        </button>
      </div>
    </Modal>
  );
}

// ── Item Form ─────────────────────────────────────────────────────
function ItemForm({ initial={}, onSave, onCancel }) {
  const [name,setName] = useState(initial.name||"");
  const [price,setPrice] = useState(initial.price??500);
  const [emoji,setEmoji] = useState(initial.emoji||"🛍️");
  const [category,setCategory] = useState(initial.category||"");
  const [image,setImage] = useState(initial.image||null);
  const [stock,setStock] = useState(initial.stock??null);
  const [trackStock,setTrackStock] = useState(initial.stock!==null&&initial.stock!==undefined);
  const [variants,setVariants] = useState(initial.variants||[]);
  const fileRef = useRef();

  const handleImage = async e => { const f=e.target.files[0]; if(f){ const b=await toBase64(f); setImage(b); } };
  const addVariant = () => setVariants(p=>[...p,{id:uid(),label:"サイズ",required:true,options:[{id:uid(),name:"S",priceAdj:0},{id:uid(),name:"L",priceAdj:50}]}]);
  const removeVariant = id => setVariants(p=>p.filter(v=>v.id!==id));
  const updateVariant = (id,key,val) => setVariants(p=>p.map(v=>v.id===id?{...v,[key]:val}:v));
  const addOption = vid => setVariants(p=>p.map(v=>v.id===vid?{...v,options:[...v.options,{id:uid(),name:"",priceAdj:0}]}:v));
  const removeOption = (vid,oid) => setVariants(p=>p.map(v=>v.id===vid?{...v,options:v.options.filter(o=>o.id!==oid)}:v));
  const updateOption = (vid,oid,key,val) => setVariants(p=>p.map(v=>v.id===vid?{...v,options:v.options.map(o=>o.id===oid?{...o,[key]:val}:o)}:v));

  return (
    <div style={{display:"flex",flexDirection:"column",gap:".85rem"}}>
      {/* 画像 + 基本情報 */}
      <div style={{display:"flex",gap:".75rem",alignItems:"flex-start"}}>
        <div onClick={()=>fileRef.current.click()} style={{width:76,height:76,borderRadius:"1rem",border:`2px dashed ${C.pinkL}`,background:C.pinkLL,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",cursor:"pointer",overflow:"hidden",flexShrink:0,position:"relative"}}>
          {image ? <img src={image} style={{width:"100%",height:"100%",objectFit:"cover"}}/> : <><div style={{color:C.pinkL,width:22,height:22}}><Ic.Img/></div><span style={{color:C.pinkL,fontSize:".65rem",marginTop:4,fontWeight:700}}>画像</span></>}
        </div>
        <input ref={fileRef} type="file" accept="image/*" style={{display:"none"}} onChange={handleImage}/>
        <div style={{flex:1,display:"flex",flexDirection:"column",gap:".5rem"}}>
          <div style={{display:"grid",gridTemplateColumns:"50px 1fr",gap:".5rem"}}>
            <div><span style={lbl}>絵文字</span><input value={emoji} onChange={e=>setEmoji(e.target.value)} maxLength={2} style={{...inp,textAlign:"center",fontSize:"1.3rem",padding:".3rem"}}/></div>
            <div><span style={lbl}>商品名</span><input value={name} onChange={e=>setName(e.target.value)} placeholder="例：カフェラテ" style={inp}/></div>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:".5rem"}}>
            <div><span style={lbl}>価格（円）</span><input type="number" value={price} onChange={e=>setPrice(e.target.value)} style={inp}/></div>
            <div><span style={lbl}>カテゴリ</span><input value={category} onChange={e=>setCategory(e.target.value)} placeholder="ドリンク" style={inp}/></div>
          </div>
        </div>
      </div>

      {/* 在庫 */}
      <div style={{background:C.bgSoft,border:`1.5px solid ${C.border}`,borderRadius:"1rem",padding:".75rem"}}>
        <div style={{display:"flex",alignItems:"center",gap:".6rem",marginBottom:trackStock?".75rem":0}}>
          <button onClick={()=>setTrackStock(p=>!p)} style={{...B,width:22,height:22,borderRadius:"6px",background:trackStock?C.pinkGrad:"transparent",border:`2px solid ${trackStock?C.pink:C.border}`,flexShrink:0,boxShadow:trackStock?"0 2px 8px rgba(255,107,157,.3)":"none"}}>
            {trackStock&&<span style={{color:"#fff",fontSize:".72rem",fontWeight:900}}>✓</span>}
          </button>
          <span style={{color:C.textMid,fontSize:".83rem",fontWeight:700}}>📦 在庫管理する</span>
        </div>
        {trackStock&&(
          <div style={{display:"flex",flexDirection:"column",gap:".5rem"}}>
            {/* バリアントがある場合はオプションごとに在庫設定 */}
            {variants.length>0 ? (
              <div>
                <span style={{...lbl,marginBottom:".4rem"}}>オプションごとの在庫</span>
                {variants.map(v=>(
                  <div key={v.id} style={{marginBottom:".5rem"}}>
                    <div style={{color:C.textSub,fontSize:".72rem",fontWeight:700,marginBottom:".3rem"}}>{v.label}</div>
                    <div style={{display:"flex",flexDirection:"column",gap:".3rem"}}>
                      {v.options.map(o=>(
                        <div key={o.id} style={{display:"flex",alignItems:"center",gap:".5rem"}}>
                          <span style={{color:C.textMid,fontSize:".83rem",fontWeight:600,minWidth:40}}>{o.name}</span>
                          <input type="number" value={o.stock??""} min={0} placeholder="∞"
                            onChange={e=>updateOption(v.id,o.id,"stock",e.target.value===""?null:Number(e.target.value))}
                            style={{...inp,flex:1,padding:".35rem .6rem",fontSize:".85rem"}}/>
                          <span style={{color:C.textSub,fontSize:".75rem"}}>個</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
                <div style={{color:C.textSub,fontSize:".7rem",marginTop:".25rem"}}>空欄は在庫無制限</div>
              </div>
            ) : (
              <div><span style={lbl}>在庫数</span><input type="number" value={stock??0} onChange={e=>setStock(Number(e.target.value))} min={0} style={inp}/></div>
            )}
          </div>
        )}
      </div>

      {/* バリアント */}
      <div>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:".5rem"}}>
          <span style={{color:C.textSub,fontSize:".78rem",fontWeight:700}}>✦ オプション・バリアント</span>
          <button onClick={addVariant} style={{...B,background:C.pinkLL,color:C.pink,border:"none",borderRadius:"1rem",padding:"4px 12px",fontSize:".75rem",gap:3,fontWeight:700}}>➕ 追加</button>
        </div>
        {variants.map(v=>(
          <div key={v.id} style={{background:C.bgSoft,border:`1.5px solid ${C.border}`,borderRadius:"1rem",padding:".7rem",marginBottom:".5rem"}}>
            <div style={{display:"flex",gap:".5rem",alignItems:"center",marginBottom:".5rem"}}>
              <input value={v.label} onChange={e=>updateVariant(v.id,"label",e.target.value)} placeholder="サイズ" style={{...inp,flex:1,padding:".4rem .7rem",fontSize:".85rem"}}/>
              <button onClick={()=>updateVariant(v.id,"required",!v.required)} style={{...B,padding:"4px 10px",borderRadius:"1rem",fontSize:".72rem",fontWeight:700,background:v.required?C.pinkLL:"#f0f0f0",color:v.required?C.pink:C.textSub,border:"none"}}>
                {v.required?"必須":"任意"}
              </button>
              <button onClick={()=>removeVariant(v.id)} style={{...B,background:"#ffe0e8",color:"#ff6b8a",width:26,height:26,borderRadius:"50%",fontSize:".9rem"}}>✕</button>
            </div>
            {v.options.map(o=>(
              <div key={o.id} style={{display:"flex",gap:".4rem",marginBottom:".3rem",alignItems:"center"}}>
                <input value={o.name} onChange={e=>updateOption(v.id,o.id,"name",e.target.value)} placeholder="S" style={{...inp,flex:2,padding:".35rem .6rem",fontSize:".82rem"}}/>
                <input type="number" value={o.priceAdj} onChange={e=>updateOption(v.id,o.id,"priceAdj",Number(e.target.value))} style={{...inp,flex:1,padding:".35rem .6rem",fontSize:".82rem"}} placeholder="+0"/>
                <button onClick={()=>removeOption(v.id,o.id)} style={{...B,background:"#ffe0e8",color:"#ff6b8a",width:24,height:24,borderRadius:"50%",flexShrink:0,fontSize:".9rem"}}>✕</button>
              </div>
            ))}
            <button onClick={()=>addOption(v.id)} style={{...B,width:"100%",background:"#fff",border:`1.5px dashed ${C.pinkL}`,color:C.pinkL,borderRadius:".75rem",padding:"5px",fontSize:".78rem",gap:3,marginTop:".25rem",fontWeight:700}}>➕ 選択肢を追加</button>
          </div>
        ))}
      </div>

      <div style={{display:"flex",gap:".6rem"}}>
        <button onClick={onCancel} style={{...B,flex:1,background:C.bgSoft,border:`1.5px solid ${C.border}`,color:C.textSub,borderRadius:"1.25rem",padding:".7rem",fontSize:".9rem",fontWeight:700}}>やめる</button>
        <button onClick={()=>{ if(!name||!price) return; onSave({name,price:Number(price),emoji,category,image,stock:trackStock?Number(stock):null,variants}); }}
          style={{...B,flex:2,background:C.pinkGrad,color:"#fff",borderRadius:"1.25rem",padding:".7rem",fontSize:".9rem",fontWeight:800,boxShadow:"0 4px 16px rgba(255,107,157,.35)"}}>
          💾 保存する
        </button>
      </div>
    </div>
  );
}

// ── 在庫一括編集 ─────────────────────────────────────────────────
function buildEdits(items) {
  const m = {};
  items.forEach(item => {
    if (item.variants?.length > 0) {
      const opts = {};
      item.variants.forEach(v => v.options.forEach(o => { opts[o.id] = o.stock ?? ""; }));
      m[item.id] = { type: "variants", opts };
    } else {
      m[item.id] = { type: "simple", stock: item.stock ?? "" };
    }
  });
  return m;
}

function applyStockMap(items, stock) {
  return items.map(item => {
    if (item.variants?.length > 0) {
      return {
        ...item,
        variants: item.variants.map(v => ({
          ...v,
          options: v.options.map(o => ({
            ...o,
            stock: stock[o.id] !== undefined ? stock[o.id] : o.stock
          }))
        }))
      };
    }
    return { ...item, stock: stock[item.id] !== undefined ? stock[item.id] : item.stock };
  });
}

function StockBulkEdit({ items, setItems }) {
  const [edits, setEdits] = useState(() => buildEdits(items));
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [importText, setImportText] = useState("");
  const [importState, setImportState] = useState(null); // null | "ok" | "err"

  const setSimple = (itemId, val) =>
    setEdits(p => ({ ...p, [itemId]: { ...p[itemId], stock: val } }));
  const setOpt = (itemId, optId, val) =>
    setEdits(p => ({ ...p, [itemId]: { ...p[itemId], opts: { ...p[itemId].opts, [optId]: val } } }));

  const handleSave = () => {
    setItems(prev => prev.map(item => {
      const e = edits[item.id];
      if (!e) return item;
      if (e.type === "simple") return { ...item, stock: e.stock === "" ? null : Number(e.stock) };
      return {
        ...item,
        variants: item.variants.map(v => ({
          ...v,
          options: v.options.map(o => ({ ...o, stock: e.opts[o.id] === "" ? null : Number(e.opts[o.id]) }))
        }))
      };
    }));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleCopy = () => {
    const stock = {};
    items.forEach(item => {
      if (item.variants?.length > 0) {
        item.variants.forEach(v => v.options.forEach(o => { stock[o.id] = o.stock ?? null; }));
      } else {
        stock[item.id] = item.stock ?? null;
      }
    });
    navigator.clipboard.writeText(JSON.stringify(stock)).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleImport = () => {
    try {
      const stock = JSON.parse(importText.trim());
      const newItems = applyStockMap(items, stock);
      setItems(newItems);
      setEdits(buildEdits(newItems));
      setImportText("");
      setImportState("ok");
      setTimeout(() => setImportState(null), 2000);
    } catch {
      setImportState("err");
      setTimeout(() => setImportState(null), 2000);
    }
  };

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:".6rem" }}>
      {items.map(item => {
        const e = edits[item.id];
        if (!e) return null;
        return (
          <div key={item.id} style={{ background:C.bgSoft, border:`1.5px solid ${C.border}`, borderRadius:"1rem", padding:".65rem .9rem" }}>
            <div style={{ display:"flex", alignItems:"center", gap:".5rem", marginBottom: e.type==="variants" ? ".55rem" : 0 }}>
              <span style={{ fontSize:"1.1rem" }}>{item.emoji}</span>
              <span style={{ flex:1, color:C.text, fontWeight:700, fontSize:".88rem" }}>{item.name}</span>
              {e.type==="simple" && (
                <div style={{ display:"flex", alignItems:"center", gap:".35rem" }}>
                  <input type="number" value={e.stock} min={0} placeholder="∞"
                    onChange={ev => setSimple(item.id, ev.target.value)}
                    style={{ ...inp, width:64, padding:".3rem .5rem", fontSize:".9rem", fontWeight:800, textAlign:"center" }} />
                  <span style={{ color:C.textSub, fontSize:".78rem" }}>個</span>
                </div>
              )}
            </div>
            {e.type==="variants" && item.variants.map(v => (
              <div key={v.id} style={{ display:"flex", flexWrap:"wrap", gap:".35rem" }}>
                {v.options.map(o => (
                  <div key={o.id} style={{ display:"flex", alignItems:"center", gap:".3rem", background:"#fff", border:`1px solid ${C.border}`, borderRadius:".6rem", padding:".25rem .55rem" }}>
                    <span style={{ color:C.textMid, fontSize:".8rem", fontWeight:600 }}>{o.name}</span>
                    <input type="number" value={e.opts[o.id]} min={0} placeholder="∞"
                      onChange={ev => setOpt(item.id, o.id, ev.target.value)}
                      style={{ width:42, textAlign:"center", background:"transparent", border:"none", borderBottom:`1.5px solid ${C.pinkL}`, color:C.text, fontWeight:800, fontSize:".88rem", padding:".1rem", fontFamily:"'Nunito',sans-serif", outline:"none" }} />
                  </div>
                ))}
              </div>
            ))}
          </div>
        );
      })}

      <button className="pill-btn" onClick={handleSave}
        style={{ ...B, width:"100%", background: saved ? "linear-gradient(135deg,#7dd4c0,#a8e6d8)" : C.pinkGrad, color:"#fff", borderRadius:"1.25rem", padding:".75rem", fontSize:".95rem", fontWeight:800, boxShadow:"0 4px 14px rgba(255,107,157,.35)", gap:".4rem" }}>
        {saved ? "✅ 保存しました！" : "💾 在庫を一括保存"}
      </button>

      {/* 同期セクション */}
      <div style={{ display:"flex", alignItems:"center", gap:".5rem", margin:".1rem 0" }}>
        <div style={{ flex:1, height:1, background:C.border }}/>
        <span style={{ color:C.textSub, fontSize:".72rem", fontWeight:700 }}>📡 デバイス間で同期</span>
        <div style={{ flex:1, height:1, background:C.border }}/>
      </div>

      {/* エクスポート */}
      <button className="pill-btn" onClick={handleCopy}
        style={{ ...B, width:"100%", background: copied ? "linear-gradient(135deg,#7dd4c0,#a8e6d8)" : C.lavGrad, color:"#fff", borderRadius:"1.25rem", padding:".7rem", fontSize:".9rem", fontWeight:800, boxShadow:"0 4px 14px rgba(200,168,240,.35)", gap:".4rem" }}>
        {copied ? "✅ コピーしました！" : "📤 この在庫をコピー"}
      </button>

      {/* インポート */}
      <div style={{ background:C.bgSoft, border:`1.5px solid ${C.border}`, borderRadius:"1rem", padding:".75rem" }}>
        <div style={{ ...lbl, marginBottom:".4rem" }}>📥 在庫コードを貼り付けて読み込む</div>
        <textarea value={importText} onChange={e => setImportText(e.target.value)}
          placeholder="他のデバイスからコピーした在庫コードをここに貼り付け…"
          rows={3}
          style={{ ...inp, resize:"none", fontSize:".78rem", fontFamily:"monospace", marginBottom:".5rem" }}/>
        <button className="pill-btn" onClick={handleImport} disabled={!importText.trim()}
          style={{ ...B, width:"100%", borderRadius:".85rem", padding:".6rem",
            background: importState==="ok" ? "linear-gradient(135deg,#7dd4c0,#a8e6d8)" : importState==="err" ? "#ffe4e4" : importText.trim() ? "#f0e4ff" : C.bgSoft,
            color: importState==="err" ? "#e05050" : importText.trim() ? C.lavender : C.textSub,
            fontWeight:800, fontSize:".88rem", border:`1.5px solid ${importState==="err" ? "#ffb3b3" : C.lavender}` }}>
          {importState==="ok" ? "✅ 読み込みました！" : importState==="err" ? "❌ コードが正しくありません" : "📥 読み込む"}
        </button>
      </div>
    </div>
  );
}

// ── Settings Modal ────────────────────────────────────────────────
function SettingsModal({ items, setItems, payments, setPayments, onClose }) {
  const [tab,setTab] = useState("items");
  const [editItem,setEditItem] = useState(null);
  const [addingItem,setAddingItem] = useState(false);
  const [editPayment,setEditPayment] = useState(null);
  const [addingPayment,setAddingPayment] = useState(false);
  const [payName,setPayName] = useState("");
  const [payIcon,setPayIcon] = useState("💰");

  const saveItem = data => {
    if(editItem) setItems(p=>p.map(i=>i.id===editItem.id?{...i,...data}:i));
    else setItems(p=>[...p,{id:uid(),...data}]);
    setEditItem(null); setAddingItem(false);
  };
  const savePayment = () => {
    if(!payName) return;
    if(editPayment) setPayments(p=>p.map(x=>x.id===editPayment.id?{...x,name:payName,icon:payIcon}:x));
    else setPayments(p=>[...p,{id:uid(),name:payName,icon:payIcon}]);
    setEditPayment(null); setAddingPayment(false); setPayName(""); setPayIcon("💰");
  };

  const tabBtn = (t,label) => (
    <button onClick={()=>setTab(t)} style={{...B,flex:1,padding:".5rem",borderRadius:"1rem",
      background:tab===t?C.pinkGrad:"transparent",color:tab===t?"#fff":C.textSub,
      fontWeight:tab===t?800:600,fontSize:".83rem",boxShadow:tab===t?"0 3px 12px rgba(255,107,157,.3)":"none"}}>
      {label}
    </button>
  );

  return (
    <Modal title="⚙️ 設定" onClose={onClose} wide>
      <div style={{display:"flex",gap:".4rem",marginBottom:"1rem",background:C.bgSoft,borderRadius:"1.25rem",padding:"4px"}}>
        {tabBtn("items","🛍️ 商品管理")}
        {tabBtn("stock","📦 在庫編集")}
        {tabBtn("payments","💳 決済方法")}
      </div>

      {tab==="items" && (
        <div>
          {(addingItem||editItem) ? (
            <ItemForm initial={editItem||{}} onSave={saveItem} onCancel={()=>{setAddingItem(false);setEditItem(null);}}/>
          ) : (
            <>
              <div style={{display:"flex",flexDirection:"column",gap:".45rem",marginBottom:".75rem"}}>
                {items.map(item=>(
                  <div key={item.id} style={{display:"flex",alignItems:"center",gap:".65rem",background:C.bgSoft,borderRadius:"1rem",padding:".6rem .85rem",border:`1.5px solid ${C.border}`}}>
                    {item.image ? <img src={item.image} style={{width:38,height:38,borderRadius:".65rem",objectFit:"cover",flexShrink:0}}/> : <span style={{fontSize:"1.25rem",flexShrink:0}}>{item.emoji}</span>}
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{color:C.text,fontSize:".88rem",fontWeight:700,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{item.name}</div>
                      <div style={{display:"flex",gap:".5rem",flexWrap:"wrap"}}>
                        <span style={{color:C.pink,fontSize:".78rem",fontWeight:700}}>{fmt(item.price)}</span>
                        {item.stock!==null&&<span style={{color:"#7dc87d",fontSize:".75rem",fontWeight:600}}>在庫:{item.stock}</span>}
                        {item.variants?.length>0&&<span style={{color:C.lavender,fontSize:".72rem",fontWeight:600}}>オプション{item.variants.length}件</span>}
                      </div>
                    </div>
                    <button onClick={()=>setEditItem(item)} style={{...B,background:C.pinkLL,color:C.pink,width:32,height:32,borderRadius:"50%",fontSize:"1rem"}}>✏️</button>
                    <button onClick={()=>{ LS.removeImage(item.id); setItems(p=>p.filter(i=>i.id!==item.id)); }} style={{...B,background:"#ffe4e4",color:"#ff6060",width:32,height:32,borderRadius:"50%",fontSize:"1rem"}}>🗑️</button>
                  </div>
                ))}
              </div>
              <button onClick={()=>setAddingItem(true)} style={{...B,width:"100%",background:C.pinkLL,border:`2px dashed ${C.pinkL}`,color:C.pink,borderRadius:"1rem",padding:".65rem",fontSize:".9rem",gap:4,fontWeight:700}}>➕ 商品を追加</button>
              <UpdateMasterButton setItems={setItems}/>
            </>
          )}
        </div>
      )}

      {tab==="stock" && <StockBulkEdit items={items} setItems={setItems}/>}

      {tab==="payments" && (
        <div>
          {(addingPayment||editPayment) ? (
            <div style={{display:"flex",flexDirection:"column",gap:".75rem"}}>
              <div style={{display:"grid",gridTemplateColumns:"54px 1fr",gap:".6rem"}}>
                <div><span style={lbl}>アイコン</span><input value={payIcon} onChange={e=>setPayIcon(e.target.value)} maxLength={2} style={{...inp,textAlign:"center",fontSize:"1.3rem",padding:".3rem"}}/></div>
                <div><span style={lbl}>名前</span><input value={payName} onChange={e=>setPayName(e.target.value)} placeholder="現金" style={inp}/></div>
              </div>
              <div style={{display:"flex",gap:".6rem"}}>
                <button onClick={()=>{setAddingPayment(false);setEditPayment(null);setPayName("");setPayIcon("💰");}} style={{...B,flex:1,background:C.bgSoft,border:`1.5px solid ${C.border}`,color:C.textSub,borderRadius:"1.25rem",padding:".65rem",fontSize:".88rem",fontWeight:700}}>やめる</button>
                <button onClick={savePayment} style={{...B,flex:2,background:C.pinkGrad,color:"#fff",borderRadius:"1.25rem",padding:".65rem",fontSize:".88rem",fontWeight:800,boxShadow:"0 4px 14px rgba(255,107,157,.35)"}}>保存する</button>
              </div>
            </div>
          ) : (
            <>
              <div style={{display:"flex",flexDirection:"column",gap:".45rem",marginBottom:".75rem"}}>
                {payments.map(p=>(
                  <div key={p.id} style={{display:"flex",alignItems:"center",gap:".65rem",background:C.bgSoft,borderRadius:"1rem",padding:".6rem .85rem",border:`1.5px solid ${C.border}`}}>
                    <span style={{fontSize:"1.25rem"}}>{p.icon}</span>
                    <span style={{flex:1,color:C.text,fontSize:".88rem",fontWeight:700}}>{p.name}</span>
                    <button onClick={()=>{setEditPayment(p);setPayName(p.name);setPayIcon(p.icon);}} style={{...B,background:C.pinkLL,color:C.pink,width:32,height:32,borderRadius:"50%",fontSize:"1rem"}}>✏️</button>
                    <button onClick={()=>setPayments(p2=>p2.filter(x=>x.id!==p.id))} style={{...B,background:"#ffe4e4",color:"#ff6060",width:32,height:32,borderRadius:"50%",fontSize:"1rem"}}>🗑️</button>
                  </div>
                ))}
              </div>
              <button onClick={()=>setAddingPayment(true)} style={{...B,width:"100%",background:C.pinkLL,border:`2px dashed ${C.pinkL}`,color:C.pink,borderRadius:"1rem",padding:".65rem",fontSize:".9rem",gap:4,fontWeight:700}}>➕ 決済方法を追加</button>
            </>
          )}
        </div>
      )}
    </Modal>
  );
}

// ── 商品マスタ最新版更新ボタン ─────────────────────────────────────
function UpdateMasterButton({ setItems }) {
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState(false);

  const handleUpdate = () => {
    setItems(DEFAULT_ITEMS);
    setConfirming(false);
    setDone(true);
    setTimeout(()=>setDone(false), 2000);
  };

  if(done) {
    return (
      <div style={{...B,width:"100%",background:"#e8f8ee",border:"1px solid #b3f0c8",color:"#3a9a5a",borderRadius:"1rem",padding:".65rem",fontSize:".9rem",fontWeight:700,marginTop:".5rem"}}>
        ✅ 最新版に更新しました！
      </div>
    );
  }

  if(confirming) {
    return (
      <div style={{background:"#fff8e8",border:"1px solid #ffd97d",borderRadius:"1rem",padding:".75rem",marginTop:".5rem"}}>
        <div style={{color:"#b8860a",fontSize:".82rem",fontWeight:700,marginBottom:".5rem",textAlign:"center"}}>
          商品リストを最新版に置き換えます。<br/>追加・編集した内容は失われます。
        </div>
        <div style={{display:"flex",gap:".5rem"}}>
          <button onClick={()=>setConfirming(false)}
            style={{...B,flex:1,background:"#fff",border:`1px solid ${C.border}`,color:C.textSub,borderRadius:".75rem",padding:".5rem",fontSize:".85rem",fontWeight:700}}>
            やめる
          </button>
          <button onClick={handleUpdate}
            style={{...B,flex:1,background:"#e8a820",color:"#fff",borderRadius:".75rem",padding:".5rem",fontSize:".85rem",fontWeight:700}}>
            更新する
          </button>
        </div>
      </div>
    );
  }

  return (
    <button onClick={()=>setConfirming(true)}
      style={{...B,width:"100%",background:"#fff8e8",border:`2px dashed #ffd97d`,color:"#b8860a",borderRadius:"1rem",padding:".65rem",fontSize:".88rem",gap:4,fontWeight:700,marginTop:".5rem"}}>
      🔄 商品マスタを最新版に更新
    </button>
  );
}

// ── 商品マスタ最新版更新ボタン終わり ────────────────────────────────
function CancelableRecord({ h, cancelRecord }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <div style={{background:h.cancelled?"#f8f4f6":"#fff",border:`1.5px solid ${h.cancelled?C.border:"#f5d0e0"}`,borderRadius:"1.25rem",padding:".8rem 1rem",opacity:h.cancelled?.6:1}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:".4rem",gap:".5rem"}}>
        <div>
          <span style={{color:h.cancelled?C.textSub:C.text,fontWeight:800,fontSize:".95rem",textDecoration:h.cancelled?"line-through":"none"}}>{fmt(h.total)}</span>
          {h.cancelled&&<span style={{marginLeft:6,background:"#ffe4e4",color:"#e05050",fontSize:".68rem",fontWeight:700,borderRadius:"1rem",padding:"1px 7px"}}>取消済</span>}
        </div>
        <span style={{color:C.textSub,fontSize:".72rem",flexShrink:0}}>{new Date(h.date).toLocaleString("ja-JP")}</span>
      </div>
      <div style={{color:C.textSub,fontSize:".75rem",marginBottom:".4rem"}}>{h.paymentIcon} {h.paymentName}</div>
      <div style={{display:"flex",flexDirection:"column",gap:2,marginBottom:".5rem"}}>
        {h.items.map((it,i)=>(
          <div key={i} style={{display:"flex",justifyContent:"space-between",fontSize:".78rem"}}>
            <span style={{color:C.textMid}}>{it.emoji} {it.name}{it.variantLabel?` (${it.variantLabel})`:""} ×{it.qty}</span>
            <span style={{color:C.pink,fontWeight:700}}>{fmt((it.unitPrice||0)*it.qty)}</span>
          </div>
        ))}
      </div>
      {!h.cancelled&&!confirming&&(
        <button onClick={()=>setConfirming(true)}
          style={{...B,width:"100%",background:"#fff0f0",border:"1px solid #ffb3b3",color:"#e05050",borderRadius:".75rem",padding:".45rem",fontSize:".78rem",fontWeight:700,gap:4}}>
          🔄 この会計を取り消す
        </button>
      )}
      {!h.cancelled&&confirming&&(
        <div style={{background:"#fff0f0",border:"1px solid #ffb3b3",borderRadius:".75rem",padding:".6rem .75rem"}}>
          <div style={{color:"#e05050",fontSize:".8rem",fontWeight:700,marginBottom:".5rem",textAlign:"center"}}>本当に取り消しますか？</div>
          <div style={{display:"flex",gap:".5rem"}}>
            <button onClick={()=>setConfirming(false)}
              style={{...B,flex:1,background:C.bgSoft,border:`1px solid ${C.border}`,color:C.textSub,borderRadius:".6rem",padding:".4rem",fontSize:".8rem",fontWeight:700}}>
              やめる
            </button>
            <button onClick={()=>{ cancelRecord(h.id); setConfirming(false); }}
              style={{...B,flex:1,background:"#e05050",color:"#fff",borderRadius:".6rem",padding:".4rem",fontSize:".8rem",fontWeight:700}}>
              取り消す
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Sales Report ──────────────────────────────────────────────────
function SalesReport({ history, cancelRecord, onClose }) {
  const [mode, setMode]         = useState("day");   // day | range | all
  const [targetDate, setTargetDate] = useState(today());
  const [rangeFrom, setRangeFrom]   = useState(new Date().toISOString().slice(0,10));
  const [rangeTo,   setRangeTo]     = useState(new Date().toISOString().slice(0,10));
  const [innerTab,  setInnerTab]    = useState("summary"); // summary | transactions

  // フィルタリング（取り消し済みを除外）
  const filtered = history.filter(h => {
    if(h.cancelled) return false;
    const d = new Date(h.date);
    if (mode === "day")   return d.toLocaleDateString("ja-JP") === targetDate;
    if (mode === "range") {
      const from = new Date(rangeFrom); from.setHours(0,0,0,0);
      const to   = new Date(rangeTo);   to.setHours(23,59,59,999);
      return d >= from && d <= to;
    }
    return true; // all
  });

  const totalSales = filtered.reduce((s,h)=>s+h.total,0);
  const totalCount = filtered.length;

  const byPayment = {};
  filtered.forEach(h=>{ const k=`${h.paymentName}`; if(!byPayment[k]){byPayment[k]={icon:h.paymentIcon,count:0,total:0};} byPayment[k].count++; byPayment[k].total+=h.total; });

  const byItem = {};
  filtered.forEach(h=>{ h.items.forEach(it=>{ const k=`${it.name}`; if(!byItem[k]){byItem[k]={emoji:it.emoji,qty:0,total:0};} byItem[k].qty+=it.qty; byItem[k].total+=(it.unitPrice||0)*it.qty; }); });
  const sortedItems = Object.entries(byItem).sort((a,b)=>b[1].total-a[1].total);

  const byHour = {};
  filtered.forEach(h=>{ const hr=new Date(h.date).getHours(); if(!byHour[hr])byHour[hr]=0; byHour[hr]+=h.total; });
  const maxHourVal = Math.max(...Object.values(byHour),1);

  const todayStr = new Date().toISOString().slice(0,10);

  // CSV出力
  const exportCSV = () => {
    const rows = [
      ["日時","合計金額","決済方法","商品名","オプション","個数","単価","小計"]
    ];
    filtered.forEach(h => {
      const dt = new Date(h.date).toLocaleString("ja-JP");
      h.items.forEach((it,i) => {
        rows.push([
          i===0 ? dt : "",
          i===0 ? h.total : "",
          i===0 ? h.paymentName : "",
          it.name,
          it.variantLabel || "",
          it.qty,
          it.unitPrice || "",
          (it.unitPrice||0)*it.qty,
        ]);
      });
    });
    // 決済方法サマリー
    rows.push([]);
    rows.push(["【決済方法別集計】","","","","","","",""]);
    rows.push(["決済方法","件数","合計","","","","",""]);
    Object.entries(byPayment).forEach(([k,v])=>{
      rows.push([k, v.count+"件", v.total,"","","","",""]);
    });
    // 商品サマリー
    rows.push([]);
    rows.push(["【商品別集計】","","","","","","",""]);
    rows.push(["商品名","個数合計","売上合計","","","","",""]);
    sortedItems.forEach(([k,v])=>{
      rows.push([k, v.qty, v.total,"","","","",""]);
    });

    const bom = "\uFEFF";
    const csv = bom + rows.map(r=>r.map(c=>`"${String(c).replace(/"/g,'""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], {type:"text/csv;charset=utf-8;"});
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    const label = mode==="day" ? targetDate.replace(/\//g,"-") : mode==="range" ? `${rangeFrom}_${rangeTo}` : "全期間";
    a.href = url; a.download = `売上レポート_${label}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  const modeBtn = (m,label) => (
    <button onClick={()=>setMode(m)} style={{...B,flex:1,padding:".4rem",borderRadius:"1rem",
      background:mode===m?C.pinkGrad:"transparent", color:mode===m?"#fff":C.textSub,
      fontWeight:mode===m?800:600, fontSize:".78rem",
      boxShadow:mode===m?"0 3px 10px rgba(255,107,157,.3)":"none"}}>
      {label}
    </button>
  );
  const tabBtn2 = (t,label) => (
    <button onClick={()=>setInnerTab(t)} style={{...B,flex:1,padding:".35rem",borderRadius:".75rem",
      background:innerTab===t?C.lavGrad:"transparent", color:innerTab===t?"#fff":C.textSub,
      fontWeight:innerTab===t?800:600, fontSize:".78rem"}}>
      {label}
    </button>
  );

  return (
    <Modal title="📊 売上レポート" onClose={onClose} wide>
      <div style={{display:"flex",flexDirection:"column",gap:".85rem"}}>

        {/* 期間モード */}
        <div style={{display:"flex",gap:".35rem",background:C.bgSoft,borderRadius:"1.25rem",padding:"4px"}}>
          {modeBtn("day","📅 日別")}
          {modeBtn("range","📆 期間")}
          {modeBtn("all","📋 全期間")}
        </div>

        {/* 日付入力 */}
        {mode==="day"&&(
          <input type="date" defaultValue={todayStr}
            onChange={e=>{ const d=new Date(e.target.value); setTargetDate(d.toLocaleDateString("ja-JP")); }}
            style={{...inp,padding:".45rem .8rem"}}/>
        )}
        {mode==="range"&&(
          <div style={{display:"grid",gridTemplateColumns:"1fr auto 1fr",gap:".4rem",alignItems:"center"}}>
            <input type="date" value={rangeFrom} onChange={e=>setRangeFrom(e.target.value)} style={{...inp,padding:".45rem .6rem",fontSize:".85rem"}}/>
            <span style={{color:C.textSub,fontSize:".8rem",fontWeight:700}}>〜</span>
            <input type="date" value={rangeTo}   onChange={e=>setRangeTo(e.target.value)}   style={{...inp,padding:".45rem .6rem",fontSize:".85rem"}}/>
          </div>
        )}

        {/* サマリーカード */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:".6rem"}}>
          {[["💰 売上合計",fmt(totalSales),C.pinkGrad],["🧾 件数",`${totalCount}件`,C.lavGrad]].map(([label,val,bg])=>(
            <div key={label} style={{background:bg,borderRadius:"1.25rem",padding:"1rem 1rem .85rem",boxShadow:"0 4px 16px rgba(200,168,240,.2)"}}>
              <div style={{color:"rgba(255,255,255,.8)",fontSize:".72rem",marginBottom:4,fontWeight:700}}>{label}</div>
              <div style={{color:"#fff",fontSize:"1.3rem",fontWeight:900,fontFamily:"'Nunito',sans-serif"}}>{val}</div>
            </div>
          ))}
        </div>

        {filtered.length===0 ? (
          <div style={{textAlign:"center",color:C.textSub,padding:"2rem",fontSize:".9rem"}}>🌸 この期間の売上はありません</div>
        ) : (<>

          {/* サブタブ */}
          <div style={{display:"flex",gap:".35rem",background:C.bgSoft,borderRadius:"1rem",padding:"3px"}}>
            {tabBtn2("summary","📈 集計")}
            {tabBtn2("transactions","🧾 取引明細")}
          </div>

          {innerTab==="summary"&&(<>
            {/* 時間帯グラフ */}
            {Object.keys(byHour).length>0&&(
              <div style={{background:C.bgSoft,border:`1.5px solid ${C.border}`,borderRadius:"1.25rem",padding:"1rem"}}>
                <div style={{color:C.textSub,fontSize:".75rem",fontWeight:700,marginBottom:".65rem"}}>⏰ 時間帯別売上</div>
                <div style={{display:"flex",alignItems:"flex-end",gap:"2px",height:56}}>
                  {Array.from({length:24},(_,i)=>{
                    const val=byHour[i]||0; const h=Math.round((val/maxHourVal)*56);
                    return (
                      <div key={i} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:2}}>
                        <div style={{width:"100%",height:h||2,background:h>0?C.pinkGrad:C.border,borderRadius:"3px 3px 0 0",minHeight:2}}/>
                        {i%6===0&&<span style={{color:C.textSub,fontSize:".5rem",fontWeight:700}}>{i}</span>}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 決済方法別 */}
            <div style={{background:C.bgSoft,border:`1.5px solid ${C.border}`,borderRadius:"1.25rem",padding:"1rem"}}>
              <div style={{color:C.textSub,fontSize:".75rem",fontWeight:700,marginBottom:".6rem"}}>💳 決済方法別</div>
              <div style={{display:"flex",flexDirection:"column",gap:".4rem"}}>
                {Object.entries(byPayment).map(([k,v])=>{
                  const pct = Math.round((v.total/totalSales)*100);
                  return (
                    <div key={k}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:3}}>
                        <span style={{color:C.textMid,fontSize:".83rem",fontWeight:600}}>{v.icon} {k}</span>
                        <div>
                          <span style={{color:C.pink,fontSize:".88rem",fontWeight:800}}>{fmt(v.total)}</span>
                          <span style={{color:C.textSub,fontSize:".72rem",marginLeft:6}}>({v.count}件 / {pct}%)</span>
                        </div>
                      </div>
                      <div style={{height:6,background:C.border,borderRadius:99,overflow:"hidden"}}>
                        <div style={{height:"100%",width:`${pct}%`,background:C.pinkGrad,borderRadius:99,transition:"width .4s"}}/>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 商品別ランキング */}
            <div style={{background:C.bgSoft,border:`1.5px solid ${C.border}`,borderRadius:"1.25rem",padding:"1rem"}}>
              <div style={{color:C.textSub,fontSize:".75rem",fontWeight:700,marginBottom:".6rem"}}>⭐ 商品別売上</div>
              <div style={{display:"flex",flexDirection:"column",gap:".4rem"}}>
                {sortedItems.map(([k,v],i)=>(
                  <div key={k} style={{display:"flex",alignItems:"center",gap:".6rem",padding:".45rem .6rem",background:"#fff",borderRadius:".75rem"}}>
                    <span style={{color:i===0?"#ffd700":i===1?"#c0c0c0":i===2?"#cd7f32":C.textSub,fontSize:".85rem",fontWeight:900,width:18,textAlign:"center"}}>{i+1}</span>
                    <span style={{fontSize:"1rem"}}>{v.emoji}</span>
                    <span style={{flex:1,color:C.textMid,fontSize:".83rem",fontWeight:600}}>{k}</span>
                    <span style={{color:C.textSub,fontSize:".75rem",marginRight:4}}>×{v.qty}個</span>
                    <span style={{color:C.pink,fontSize:".88rem",fontWeight:800}}>{fmt(v.total)}</span>
                  </div>
                ))}
              </div>
            </div>
          </>)}

          {innerTab==="transactions"&&(
            <div style={{display:"flex",flexDirection:"column",gap:".45rem"}}>
              {[...filtered].reverse().map(h=>(
                <CancelableRecord key={h.id} h={h} cancelRecord={cancelRecord}/>
              ))}
            </div>
          )}

          {/* CSVエクスポート */}
          <button className="pill-btn" onClick={exportCSV}
            style={{...B,width:"100%",background:"linear-gradient(135deg,#7dd4c0,#a8e6d8)",color:"#fff",borderRadius:"1.25rem",padding:".75rem",fontSize:".95rem",fontWeight:800,boxShadow:"0 4px 14px rgba(125,212,192,.4)",gap:".4rem"}}>
            📥 CSVでダウンロード
          </button>
        </>)}
      </div>
    </Modal>
  );
}

// ── レジ金管理 ────────────────────────────────────────────────────
const COINS = [
  { label:"500円", value:500, emoji:"🟡" },
  { label:"100円", value:100, emoji:"⚪" },
  { label:"50円",  value:50,  emoji:"🔘" },
  { label:"10円",  value:10,  emoji:"🟤" },
  { label:"5円",   value:5,   emoji:"🟠" },
  { label:"1円",   value:1,   emoji:"⚫" },
];
const BILLS = [
  { label:"10,000円", value:10000, emoji:"💴" },
  { label:"5,000円",  value:5000,  emoji:"💵" },
  { label:"1,000円",  value:1000,  emoji:"💶" },
];
const DENOMINATIONS = [...BILLS, ...COINS];

function CashDrawer({ onClose }) {
  const [counts, setCounts] = useState(() => LS.get("reg_cashdrawer", {}));
  const [openingRaw, setOpeningRaw] = useState(() => LS.get("reg_opening_cash", ""));
  const [tab, setTab] = useState("drawer"); // drawer | history
  const [snapHistory, setSnapHistory] = useState(() => LS.get("reg_cash_snaps", []));

  const update = (val, delta) => {
    setCounts(prev => {
      const next = { ...prev, [val]: Math.max(0, (prev[val] || 0) + delta) };
      LS.set("reg_cashdrawer", next);
      return next;
    });
  };
  const setCount = (val, n) => {
    setCounts(prev => {
      const next = { ...prev, [val]: Math.max(0, Number(n) || 0) };
      LS.set("reg_cashdrawer", next);
      return next;
    });
  };

  const total = DENOMINATIONS.reduce((s, d) => s + d.value * (counts[d.value] || 0), 0);
  const opening = Number(openingRaw) || 0;
  const diff = total - opening;

  const saveSnap = () => {
    const snap = { id: uid(), date: Date.now(), counts: { ...counts }, total };
    const next = [...snapHistory, snap];
    setSnapHistory(next);
    LS.set("reg_cash_snaps", next);
  };

  const tabBtn = (t, label) => (
    <button onClick={() => setTab(t)} style={{ ...B, flex:1, padding:".45rem", borderRadius:"1rem",
      background: tab===t ? C.pinkGrad : "transparent",
      color: tab===t ? "#fff" : C.textSub, fontWeight: tab===t ? 800 : 600, fontSize:".82rem",
      boxShadow: tab===t ? "0 3px 10px rgba(255,107,157,.3)" : "none" }}>
      {label}
    </button>
  );

  return (
    <Modal title="💰 レジ金管理" onClose={onClose} wide>
      <div style={{ display:"flex", gap:".4rem", marginBottom:"1rem", background:C.bgSoft, borderRadius:"1.25rem", padding:"4px" }}>
        {tabBtn("drawer", "🪙 枚数入力")}
        {tabBtn("history", "📋 記録")}
      </div>

      {tab === "drawer" && (
        <div style={{ display:"flex", flexDirection:"column", gap:".75rem" }}>
          {/* 開始金額 */}
          <div style={{ background:C.bgSoft, border:`1.5px solid ${C.border}`, borderRadius:"1rem", padding:".75rem 1rem" }}>
            <div style={{ ...lbl, marginBottom:".4rem" }}>🏁 開始レジ金（基準額）</div>
            <div style={{ display:"flex", alignItems:"center", gap:".4rem" }}>
              <span style={{ color:C.textSub, fontWeight:700 }}>¥</span>
              <input type="number" value={openingRaw} onChange={e => { setOpeningRaw(e.target.value); LS.set("reg_opening_cash", e.target.value); }}
                placeholder="30000" style={{ ...inp, flex:1, fontSize:"1.1rem", fontWeight:800 }} />
            </div>
          </div>

          {/* 紙幣 */}
          <div style={{ background:"#fff", border:`1.5px solid ${C.border}`, borderRadius:"1rem", overflow:"hidden" }}>
            <div style={{ padding:".5rem 1rem", background:C.pinkLL, borderBottom:`1px solid ${C.border}` }}>
              <span style={{ color:C.pink, fontSize:".78rem", fontWeight:800 }}>💴 紙幣</span>
            </div>
            {BILLS.map(d => (
              <div key={d.value} style={{ display:"flex", alignItems:"center", padding:".6rem 1rem", borderBottom:`1px solid ${C.bgSoft}`, gap:".75rem" }}>
                <span style={{ fontSize:"1.1rem" }}>{d.emoji}</span>
                <span style={{ flex:1, color:C.text, fontWeight:700, fontSize:".9rem" }}>{d.label}</span>
                <div style={{ display:"flex", alignItems:"center", gap:".5rem" }}>
                  <button onClick={() => update(d.value, -1)} style={{ ...B, background:C.pinkLL, color:C.pink, borderRadius:"50%", width:28, height:28, fontSize:"1rem" }}>－</button>
                  <input type="number" value={counts[d.value] || 0} onChange={e => setCount(d.value, e.target.value)}
                    style={{ width:44, textAlign:"center", background:C.bgSoft, border:`1.5px solid ${C.border}`, borderRadius:".5rem", color:C.text, fontWeight:800, fontSize:".95rem", padding:".25rem", fontFamily:"'Nunito',sans-serif" }} />
                  <button onClick={() => update(d.value, 1)} style={{ ...B, background:C.pinkLL, color:C.pink, borderRadius:"50%", width:28, height:28, fontSize:"1rem" }}>＋</button>
                </div>
                <span style={{ color:C.textMid, fontSize:".82rem", fontWeight:700, minWidth:"5rem", textAlign:"right" }}>
                  {fmt(d.value * (counts[d.value] || 0))}
                </span>
              </div>
            ))}
          </div>

          {/* 硬貨 */}
          <div style={{ background:"#fff", border:`1.5px solid ${C.border}`, borderRadius:"1rem", overflow:"hidden" }}>
            <div style={{ padding:".5rem 1rem", background:C.pinkLL, borderBottom:`1px solid ${C.border}` }}>
              <span style={{ color:C.pink, fontSize:".78rem", fontWeight:800 }}>🪙 硬貨</span>
            </div>
            {COINS.map(d => (
              <div key={d.value} style={{ display:"flex", alignItems:"center", padding:".6rem 1rem", borderBottom:`1px solid ${C.bgSoft}`, gap:".75rem" }}>
                <span style={{ fontSize:"1.1rem" }}>{d.emoji}</span>
                <span style={{ flex:1, color:C.text, fontWeight:700, fontSize:".9rem" }}>{d.label}</span>
                <div style={{ display:"flex", alignItems:"center", gap:".5rem" }}>
                  <button onClick={() => update(d.value, -1)} style={{ ...B, background:C.pinkLL, color:C.pink, borderRadius:"50%", width:28, height:28, fontSize:"1rem" }}>－</button>
                  <input type="number" value={counts[d.value] || 0} onChange={e => setCount(d.value, e.target.value)}
                    style={{ width:44, textAlign:"center", background:C.bgSoft, border:`1.5px solid ${C.border}`, borderRadius:".5rem", color:C.text, fontWeight:800, fontSize:".95rem", padding:".25rem", fontFamily:"'Nunito',sans-serif" }} />
                  <button onClick={() => update(d.value, 1)} style={{ ...B, background:C.pinkLL, color:C.pink, borderRadius:"50%", width:28, height:28, fontSize:"1rem" }}>＋</button>
                </div>
                <span style={{ color:C.textMid, fontSize:".82rem", fontWeight:700, minWidth:"5rem", textAlign:"right" }}>
                  {fmt(d.value * (counts[d.value] || 0))}
                </span>
              </div>
            ))}
          </div>

          {/* 合計 */}
          <div style={{ background: diff < 0 ? "#fff0f0" : diff > 0 ? "#f0fff4" : C.pinkLL, border:`1.5px solid ${diff < 0 ? "#ffb3b3" : diff > 0 ? "#b3f0c8" : C.pinkL}`, borderRadius:"1.25rem", padding:"1rem 1.25rem" }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom: opening > 0 ? ".5rem" : 0 }}>
              <span style={{ color:C.textMid, fontWeight:700 }}>💰 合計</span>
              <span style={{ color:C.pink, fontSize:"1.5rem", fontWeight:900, fontFamily:"'Nunito',sans-serif" }}>{fmt(total)}</span>
            </div>
            {opening > 0 && (
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", paddingTop:".5rem", borderTop:`1px solid ${C.border}` }}>
                <span style={{ color:C.textSub, fontSize:".83rem", fontWeight:700 }}>基準差額</span>
                <span style={{ color: diff === 0 ? C.textMid : diff > 0 ? "#3a9a5a" : "#e05050", fontWeight:900, fontSize:"1rem" }}>
                  {diff > 0 ? "+" : ""}{fmt(diff)}
                </span>
              </div>
            )}
          </div>

          <button className="pill-btn" onClick={saveSnap}
            style={{ ...B, width:"100%", background:C.lavGrad, color:"#fff", borderRadius:"1.25rem", padding:".75rem", fontSize:".95rem", fontWeight:800, boxShadow:"0 4px 14px rgba(200,168,240,.4)", gap:".4rem" }}>
            📸 この状態を記録する
          </button>
        </div>
      )}

      {tab === "history" && (
        <div style={{ display:"flex", flexDirection:"column", gap:".6rem" }}>
          {snapHistory.length === 0 ? (
            <div style={{ textAlign:"center", color:C.textSub, padding:"2.5rem", fontSize:".9rem" }}>🌸 まだ記録がありません</div>
          ) : (
            [...snapHistory].reverse().map(snap => (
              <div key={snap.id} style={{ background:"#fff", border:`1.5px solid ${C.border}`, borderRadius:"1.25rem", padding:".85rem 1rem" }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:".5rem" }}>
                  <span style={{ color:C.pink, fontSize:"1.1rem", fontWeight:900 }}>{fmt(snap.total)}</span>
                  <span style={{ color:C.textSub, fontSize:".72rem" }}>{new Date(snap.date).toLocaleString("ja-JP")}</span>
                </div>
                <div style={{ display:"flex", flexWrap:"wrap", gap:".3rem" }}>
                  {DENOMINATIONS.filter(d => snap.counts[d.value] > 0).map(d => (
                    <span key={d.value} style={{ background:C.bgSoft, border:`1px solid ${C.border}`, borderRadius:".75rem", padding:"2px 8px", color:C.textMid, fontSize:".75rem", fontWeight:700 }}>
                      {d.label} × {snap.counts[d.value]}枚
                    </span>
                  ))}
                </div>
              </div>
            ))
          )}
          {snapHistory.length > 0 && (
            <button onClick={() => { setSnapHistory([]); LS.set("reg_cash_snaps", []); }}
              style={{ ...B, width:"100%", background:"#ffe4e4", color:"#e05050", borderRadius:"1rem", padding:".6rem", fontSize:".82rem", fontWeight:700, gap:4 }}>
              🗑️ 記録を全削除
            </button>
          )}
        </div>
      )}
    </Modal>
  );
}

// ── Checkout Screen ───────────────────────────────────────────────
function CheckoutScreen({ cartItems, adjustQty, payments, onComplete }) {
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [cash, setCash] = useState("");
  const total = cartItems.reduce((s,c)=>s+c.unitPrice*c.qty,0);
  const isCash = selectedPayment && payments.find(p=>p.id===selectedPayment)?.name==="現金";
  const change = isCash && cash!=="" ? Number(cash)-total : null;

  return (
    <div style={{padding:"1rem",display:"flex",flexDirection:"column",gap:".85rem",maxWidth:520,margin:"0 auto"}}>
      {/* 明細 */}
      <div style={{background:"#fff",borderRadius:"1.5rem",overflow:"hidden",boxShadow:C.shadowSm,border:`1.5px solid ${C.border}`}}>
        <div style={{padding:".65rem 1rem",background:C.pinkLL,borderBottom:`1px solid ${C.border}`}}>
          <span style={{color:C.pink,fontSize:".78rem",fontWeight:800,letterSpacing:".05em"}}>🧾 注文内容</span>
        </div>
        {cartItems.map((item,i)=>(
          <div key={i} style={{display:"flex",alignItems:"center",padding:".6rem 1rem",borderBottom:`1px solid ${C.bgSoft}`,gap:".6rem"}}>
            {item.image ? <img src={item.image} style={{width:34,height:34,borderRadius:".6rem",objectFit:"cover",flexShrink:0}}/> : <span style={{fontSize:"1rem",flexShrink:0}}>{item.emoji}</span>}
            <div style={{flex:1,minWidth:0}}>
              <div style={{color:C.text,fontSize:".85rem",fontWeight:700,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{item.name}</div>
              {item.variantLabel&&<div style={{color:C.textSub,fontSize:".72rem"}}>{item.variantLabel}</div>}
            </div>
            <div style={{display:"flex",alignItems:"center",gap:".4rem"}}>
              <button onClick={()=>adjustQty(i,-1)} style={{...B,background:C.pinkLL,color:C.pink,borderRadius:"50%",width:24,height:24,fontSize:".9rem"}}>－</button>
              <span style={{color:C.text,fontWeight:800,minWidth:"1.2rem",textAlign:"center",fontSize:".9rem"}}>{item.qty}</span>
              <button onClick={()=>adjustQty(i,1)} style={{...B,background:C.pinkLL,color:C.pink,borderRadius:"50%",width:24,height:24,fontSize:".9rem"}}>＋</button>
            </div>
            <span style={{color:C.pink,fontWeight:800,minWidth:"4.5rem",textAlign:"right",fontSize:".88rem"}}>{fmt(item.unitPrice*item.qty)}</span>
          </div>
        ))}
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:".9rem 1rem",background:C.bgSoft}}>
          <span style={{color:C.textMid,fontWeight:700,fontSize:".9rem"}}>合計</span>
          <span style={{color:C.pink,fontSize:"1.5rem",fontWeight:900,fontFamily:"'Nunito',sans-serif"}}>{fmt(total)}</span>
        </div>
      </div>

      {/* 決済方法 */}
      <div>
        <div style={{color:C.textSub,fontSize:".78rem",fontWeight:800,marginBottom:".5rem",letterSpacing:".05em"}}>💳 決済方法を選択</div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:".5rem"}}>
          {payments.map(p=>{
            const sel = selectedPayment===p.id;
            return (
              <button key={p.id} className="pill-btn" onClick={()=>setSelectedPayment(p.id)}
                style={{...B,flexDirection:"column",gap:".3rem",
                  background:sel?C.pinkGrad:"#fff",
                  border:sel?"none":`1.5px solid ${C.border}`,
                  borderRadius:"1.25rem",padding:".8rem",
                  boxShadow:sel?"0 4px 16px rgba(255,107,157,.35)":C.shadowSm}}>
                <span style={{fontSize:"1.4rem"}}>{p.icon}</span>
                <span style={{color:sel?"#fff":C.textMid,fontSize:".83rem",fontWeight:sel?800:600}}>{p.name}</span>
                {sel&&<span style={{color:"rgba(255,255,255,.8)",fontSize:".65rem"}}>✓ 選択中</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* おつり */}
      {isCash&&(
        <div style={{background:"#fff",border:`1.5px solid ${C.border}`,borderRadius:"1.25rem",padding:".85rem 1rem",boxShadow:C.shadowSm}}>
          <div style={{color:C.textSub,fontSize:".75rem",fontWeight:800,marginBottom:".4rem"}}>💴 お預かり金額</div>
          <div style={{display:"flex",alignItems:"center",gap:".5rem"}}>
            <span style={{color:C.textSub,fontWeight:700}}>¥</span>
            <input type="number" value={cash} onChange={e=>setCash(e.target.value)} placeholder="0"
              style={{flex:1,background:"transparent",border:"none",color:C.text,fontSize:"1.25rem",fontWeight:800,outline:"none",fontFamily:"'Nunito',sans-serif"}}/>
          </div>
          {change!==null&&change>=0&&(
            <div style={{display:"flex",justifyContent:"space-between",borderTop:`1.5px solid ${C.bgSoft}`,paddingTop:".5rem",marginTop:".5rem"}}>
              <span style={{color:C.textSub,fontSize:".83rem",fontWeight:700}}>おつり</span>
              <span style={{color:change>=0?"#5cb85c":"#e05050",fontWeight:900,fontSize:"1rem",fontFamily:"'Nunito',sans-serif"}}>{fmt(change)}</span>
            </div>
          )}
        </div>
      )}

      <button className="pill-btn" onClick={()=>{ if(!selectedPayment) return; onComplete(selectedPayment,total); }} disabled={!selectedPayment}
        style={{...B,width:"100%",background:selectedPayment?C.pinkGrad:"#f0e8ec",color:selectedPayment?"#fff":C.textSub,
          borderRadius:"1.5rem",padding:"1rem",fontSize:"1.05rem",fontWeight:900,
          boxShadow:selectedPayment?"0 6px 20px rgba(255,107,157,.45)":"none",gap:".5rem"}}>
        ✅ 会計を確定する
      </button>
    </div>
  );
}

// ── Completed ─────────────────────────────────────────────────────
function Completed({ info, onNext }) {
  return (
    <div style={{position:"fixed",inset:0,background:"rgba(255,240,248,.95)",backdropFilter:"blur(16px)",zIndex:300,display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",gap:"1.5rem"}}>
      <style>{`
        @keyframes popIn{0%{transform:scale(0) rotate(-10deg);opacity:0}70%{transform:scale(1.1)}100%{transform:scale(1);opacity:1}}
        @keyframes riseIn{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
        @keyframes confetti{0%{transform:translateY(-10px) rotate(0deg);opacity:1}100%{transform:translateY(120px) rotate(720deg);opacity:0}}
      `}</style>
      {/* confetti dots */}
      {["#ff6b9d","#c8a8f0","#7dd4c0","#ffd97d","#ff9ec5"].map((color,i)=>(
        <div key={i} style={{position:"absolute",top:"10%",left:`${15+i*17}%`,width:10,height:10,borderRadius:"50%",background:color,animation:`confetti 1.2s ${i*0.15}s ease-in both`}}/>
      ))}
      <div style={{fontSize:"5rem",animation:"popIn .6s cubic-bezier(.2,1.5,.4,1)"}}>🎉</div>
      <div style={{textAlign:"center",animation:"riseIn .5s .2s ease both"}}>
        <div style={{color:C.pink,fontFamily:"'Pacifico',cursive",fontSize:"1.4rem",marginBottom:".5rem"}}>お会計完了！</div>
        <div style={{color:C.text,fontSize:"2.2rem",fontWeight:900,fontFamily:"'Nunito',sans-serif"}}>{fmt(info.total)}</div>
        <div style={{color:C.textSub,fontSize:".9rem",marginTop:".4rem"}}>{info.paymentIcon} {info.paymentName}</div>
      </div>
      <button className="pill-btn" onClick={onNext} style={{...B,background:C.pinkGrad,color:"#fff",borderRadius:"2rem",padding:".85rem 2.5rem",fontSize:"1rem",fontWeight:800,boxShadow:"0 6px 24px rgba(255,107,157,.45)"}}>
        次の会計へ ✨
      </button>
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────
export default function App() {
  const [items,    setItemsRaw]    = useState(()=>LS.get("reg_items_v3",   DEFAULT_ITEMS));
  const [payments, setPaymentsRaw] = useState(()=>LS.get("reg_payments_v3",DEFAULT_PAYMENTS));
  const [history,  setHistoryRaw]  = useState(()=>LS.get("reg_history_v3", []));
  const [cart,     setCart]        = useState([]);
  const [screen,   setScreen]      = useState("pos");
  const [variantTarget, setVariantTarget] = useState(null);
  const [showSettings,  setShowSettings]  = useState(false);
  const [showReport,    setShowReport]    = useState(false);
  const [showCashDrawer,setShowCashDrawer]= useState(false);
  const [completed,     setCompleted]     = useState(null);
  const [catFilter,     setCatFilter]     = useState("ALL");

  const setItems = v => {
    const d = typeof v==="function" ? v(items) : v;
    // 画像を別キーに分離して保存（容量節約）
    const withoutImages = d.map(item => {
      if(item.image) {
        LS.setImage(item.id, item.image);
        return { ...item, image: `__img_${item.id}` };
      }
      return item;
    });
    setItemsRaw(d);
    LS.set("reg_items_v3", withoutImages);
  };
  const setPayments = v => { const d=typeof v==="function"?v(payments):v; setPaymentsRaw(d); LS.set("reg_payments_v3",d); };
  const setHistory  = v => { const d=typeof v==="function"?v(history):v;  setHistoryRaw(d);  LS.set("reg_history_v3",d); };

  // 起動時に画像を復元
  useEffect(() => {
    setItemsRaw(prev => prev.map(item => {
      if(item.image && item.image.startsWith('__img_')) {
        const img = LS.getImage(item.id);
        return { ...item, image: img || null };
      }
      return item;
    }));
  }, []);

  const categories = ["ALL",...Array.from(new Set(items.filter(i=>i.category).map(i=>i.category)))];
  const visibleItems = catFilter==="ALL" ? items : items.filter(i=>i.category===catFilter);

  // バリアントがある場合は全オプションの在庫が0のときだけSOLD OUT
  const isSoldOut = (item) => {
    if(item.variants && item.variants.length > 0) {
      return item.variants.every(v =>
        v.options.every(o => o.stock !== null && o.stock !== undefined && o.stock === 0)
      );
    }
    return item.stock === 0;
  };

  const handleItemTap = item => {
    if(isSoldOut(item)) return;
    if(item.variants?.length>0){ setVariantTarget(item); return; }
    addToCart(item,{},item.price);
  };

  const addToCart = (item,selections,unitPrice) => {
    const variantLabel = Object.values(selections).map(o=>o.name).join(" / ");
    setCart(prev=>{
      const key = item.id+"__"+variantLabel;
      const idx = prev.findIndex(c=>c._key===key);
      if(idx>=0){ const next=[...prev]; next[idx]={...next[idx],qty:next[idx].qty+1}; return next; }
      return [...prev,{...item,_key:key,qty:1,unitPrice,variantLabel,variantSelections:selections}];
    });
  };

  const adjustCartQty = (idx,delta) => {
    setCart(prev=>{ const next=[...prev]; next[idx]={...next[idx],qty:next[idx].qty+delta}; return next.filter(c=>c.qty>0); });
  };

  const cartTotal = cart.reduce((s,c)=>s+c.unitPrice*c.qty,0);
  const cartCount = cart.reduce((s,c)=>s+c.qty,0);

  const completeCheckout = (paymentId,total) => {
    const p = payments.find(x=>x.id===paymentId);
    // 在庫を減らす（バリアントごと対応）
    setItems(prev=>prev.map(item=>{
      const cartEntries = cart.filter(c=>c.id===item.id);
      if(cartEntries.length===0) return item;
      // バリアントなし：item.stockを減らす
      if(!item.variants||item.variants.length===0) {
        if(item.stock===null) return item;
        const totalQty = cartEntries.reduce((s,c)=>s+c.qty,0);
        return {...item, stock:Math.max(0,item.stock-totalQty)};
      }
      // バリアントあり：各optionのstockを減らす
      const newVariants = item.variants.map(v=>{
        const newOptions = v.options.map(o=>{
          const matched = cartEntries.filter(c=>c.variantSelections&&Object.values(c.variantSelections).some(sel=>sel.id===o.id));
          if(matched.length===0||o.stock===null||o.stock===undefined) return o;
          const qty = matched.reduce((s,c)=>s+c.qty,0);
          return {...o, stock:Math.max(0,o.stock-qty)};
        });
        return {...v, options:newOptions};
      });
      return {...item, variants:newVariants};
    }));
    const record = {
      id:uid(), date:Date.now(), total,
      paymentName:p.name, paymentIcon:p.icon,
      cancelled:false,
      items:cart.map(c=>({name:c.name,emoji:c.emoji,qty:c.qty,unitPrice:c.unitPrice,variantLabel:c.variantLabel||"",image:c.image||null,itemId:c.id,variantSelections:c.variantSelections||{}}))
    };
    setHistory(prev=>[...prev,record]);
    setCompleted({total,paymentName:p.name,paymentIcon:p.icon});
    setScreen("complete");
  };

  // 会計取り消し
  const cancelRecord = (recordId) => {
    const record = history.find(h=>h.id===recordId);
    if(!record||record.cancelled) return;
    // 在庫を戻す
    setItems(prev=>prev.map(item=>{
      const cartEntries = record.items.filter(c=>c.itemId===item.id);
      if(cartEntries.length===0) return item;
      if(!item.variants||item.variants.length===0) {
        if(item.stock===null) return item;
        const totalQty = cartEntries.reduce((s,c)=>s+c.qty,0);
        return {...item, stock:item.stock+totalQty};
      }
      const newVariants = item.variants.map(v=>{
        const newOptions = v.options.map(o=>{
          const matched = cartEntries.filter(c=>c.variantSelections&&Object.values(c.variantSelections).some(sel=>sel.id===o.id));
          if(matched.length===0||o.stock===null||o.stock===undefined) return o;
          const qty = matched.reduce((s,c)=>s+c.qty,0);
          return {...o, stock:o.stock+qty};
        });
        return {...v, options:newOptions};
      });
      return {...item, variants:newVariants};
    }));
    setHistory(prev=>prev.map(h=>h.id===recordId?{...h,cancelled:true}:h));
  };

  const nextOrder = () => { setCart([]); setCompleted(null); setScreen("pos"); };

  const lowStock  = items.filter(i => {
    if(i.variants && i.variants.length > 0) return false; // バリアントありは別管理
    return i.stock !== null && i.stock <= 3 && i.stock > 0;
  });
  const outOfStock= items.filter(i => isSoldOut(i) && (i.stock !== null || (i.variants && i.variants.length > 0)));

  const headerH = 60;
  const alertH  = (outOfStock.length+lowStock.length)>0 ? 38 : 0;

  return (
    <div style={{minHeight:"100vh",background:C.bg,fontFamily:"'Nunito',sans-serif",color:C.text}}>
      <style>{GLOBAL_CSS}</style>

      {/* ── HEADER ── */}
      <header style={{background:"#fff",borderBottom:`1.5px solid ${C.border}`,padding:".75rem 1rem",display:"flex",alignItems:"center",gap:".6rem",position:"sticky",top:0,zIndex:50,height:headerH,boxShadow:"0 2px 16px rgba(255,107,157,.08)"}}>
        {screen==="checkout"&&(
          <button onClick={()=>setScreen("pos")} style={{...B,background:C.pinkLL,color:C.pink,width:34,height:34,borderRadius:"50%",flexShrink:0,fontSize:"1.1rem"}}>←</button>
        )}
        <div style={{flex:1,display:"flex",alignItems:"center",gap:".5rem"}}>
          {screen==="pos"&&<span style={{fontSize:"1.3rem"}}>🌸</span>}
          <span style={{fontFamily:"'Pacifico',cursive",fontSize:"1.1rem",color:C.pink,letterSpacing:".02em"}}>
            {screen==="pos"?"my register":screen==="checkout"?"お会計":""}
          </span>
        </div>
        {screen==="pos"&&(
          <div style={{display:"flex",gap:".4rem"}}>
            <button onClick={()=>setShowCashDrawer(true)} style={{...B,background:C.pinkLL,color:C.pink,width:34,height:34,borderRadius:"50%",fontSize:"1.1rem"}}>💰</button>
            <button onClick={()=>setShowReport(true)}  style={{...B,background:C.pinkLL,color:C.pink,width:34,height:34,borderRadius:"50%",fontSize:"1.1rem"}}>📊</button>
            <button onClick={()=>setShowSettings(true)} style={{...B,background:C.pinkLL,color:C.pink,width:34,height:34,borderRadius:"50%",fontSize:"1.1rem"}}>⚙️</button>
          </div>
        )}
      </header>

      {/* 在庫アラート */}
      {(outOfStock.length>0||lowStock.length>0)&&screen==="pos"&&(
        <div style={{background:"#fff8fb",borderBottom:`1px solid ${C.border}`,padding:".45rem 1rem",display:"flex",gap:".5rem",overflowX:"auto",scrollbarWidth:"none",height:alertH,alignItems:"center"}}>
          {outOfStock.map(i=><span key={i.id} style={{flexShrink:0,background:"#ffe4e4",border:"1px solid #ffb3b3",borderRadius:"1rem",padding:"2px 10px",color:"#e05050",fontSize:".72rem",fontWeight:700}}>⚠ {i.name} 在庫切れ</span>)}
          {lowStock.map(i=><span key={i.id} style={{flexShrink:0,background:"#fff8e0",border:"1px solid #ffd97d",borderRadius:"1rem",padding:"2px 10px",color:"#c8900a",fontSize:".72rem",fontWeight:700}}>残{i.stock} {i.name}</span>)}
        </div>
      )}

      {/* ── POS ── */}
      {screen==="pos"&&(
        <div style={{display:"flex",flexDirection:"column",height:`calc(100dvh - ${headerH+alertH}px)`}}>
          {/* カテゴリ */}
          <div style={{display:"flex",gap:".4rem",overflowX:"auto",padding:".6rem .85rem .4rem",scrollbarWidth:"none",background:"#fff",borderBottom:`1px solid ${C.border}`}}>
            {categories.map(cat=>(
              <button key={cat} className="pill-btn" onClick={()=>setCatFilter(cat)}
                style={{...B,flexShrink:0,padding:".3rem .9rem",borderRadius:"2rem",fontSize:".8rem",fontWeight:700,
                  background:cat===catFilter?C.pinkGrad:C.bgSoft,
                  color:cat===catFilter?"#fff":C.textSub,
                  border:"none",
                  boxShadow:cat===catFilter?"0 3px 10px rgba(255,107,157,.3)":"none"}}>
                {cat==="ALL"?"🌸 すべて":cat}
              </button>
            ))}
          </div>

          {/* グリッド */}
          <div style={{flex:1,overflowY:"auto",padding:".75rem .85rem",display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(130px,1fr))",gap:".6rem",alignContent:"start"}}>
            {visibleItems.map((item,i)=>{
              const inCart = cart.filter(c=>c.id===item.id).reduce((s,c)=>s+c.qty,0);
              const soldOut = isSoldOut(item);
              return (
                <button key={item.id} className="icard" onClick={()=>handleItemTap(item)} disabled={soldOut}
                  style={{...B,flexDirection:"column",
                    background: soldOut?"#f8f0f4" : inCart>0?"#fff8fb" : "#fff",
                    border: soldOut?`1.5px solid ${C.border}` : inCart>0?`2px solid ${C.pink}`:`1.5px solid ${C.border}`,
                    borderRadius:"1.25rem",padding:".9rem .6rem .75rem",gap:".3rem",
                    position:"relative",cursor:soldOut?"not-allowed":"pointer",
                    opacity:soldOut?.55:1,
                    boxShadow: inCart>0?"0 4px 20px rgba(255,107,157,.22)":C.shadowSm,
                    animationDelay:`${i*.03}s`}}>
                  {inCart>0&&(
                    <div style={{position:"absolute",top:-8,right:-8,background:C.pinkGrad,color:"#fff",borderRadius:"50%",width:22,height:22,fontSize:".72rem",fontWeight:900,display:"flex",alignItems:"center",justifyContent:"center",boxShadow:"0 2px 8px rgba(255,107,157,.4)"}}>
                      {inCart}
                    </div>
                  )}
                  {soldOut&&(
                    <div style={{position:"absolute",top:6,left:"50%",transform:"translateX(-50%)",background:"#ffb3b3",color:"#e05050",borderRadius:"1rem",padding:"1px 8px",fontSize:".62rem",fontWeight:800,whiteSpace:"nowrap"}}>
                      SOLD OUT
                    </div>
                  )}
                  {item.image
                    ? <img src={item.image} style={{width:60,height:60,borderRadius:".75rem",objectFit:"cover"}}/>
                    : <span style={{fontSize:"1.9rem"}}>{item.emoji}</span>}
                  <span style={{color:soldOut?C.textSub:C.text,fontSize:".82rem",fontWeight:700,textAlign:"center",lineHeight:1.25,marginTop:2}}>{item.name}</span>
                  <span style={{color:soldOut?C.textSub:C.pink,fontSize:".88rem",fontWeight:900}}>{fmt(item.price)}</span>
                  {item.stock!==null&&!soldOut&&(
                    <span style={{color:item.stock<=3?"#e8a020":"#5cb85c",fontSize:".68rem",fontWeight:700}}>残{item.stock}</span>
                  )}
                  {item.variants?.length>0&&(
                    <span style={{color:C.lavender,fontSize:".65rem",fontWeight:700}}>オプションあり ▾</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* カートバー */}
          {cartCount>0&&(
            <div style={{padding:".65rem .85rem",background:"#fff",borderTop:`1.5px solid ${C.border}`,display:"flex",alignItems:"center",gap:".6rem",boxShadow:"0 -4px 20px rgba(255,107,157,.10)"}}>
              <div style={{flex:1,overflowX:"auto",display:"flex",gap:".35rem",scrollbarWidth:"none"}}>
                {cart.map((item,i)=>(
                  <div key={i} style={{flexShrink:0,display:"flex",alignItems:"center",gap:".3rem",background:C.pinkLL,border:`1px solid ${C.pinkL}`,borderRadius:".6rem",padding:".25rem .55rem"}}>
                    <span style={{fontSize:".9rem"}}>{item.emoji}</span>
                    <span style={{color:C.pink,fontSize:".75rem",fontWeight:700}}>×{item.qty}</span>
                    <div style={{display:"flex",flexDirection:"column",gap:1}}>
                      <button onClick={()=>adjustCartQty(i,-1)} style={{...B,background:"#fff",color:C.pink,borderRadius:"3px",width:14,height:14,fontSize:".7rem"}}>－</button>
                      <button onClick={()=>adjustCartQty(i, 1)} style={{...B,background:"#fff",color:C.pink,borderRadius:"3px",width:14,height:14,fontSize:".7rem"}}>＋</button>
                    </div>
                  </div>
                ))}
              </div>
              <button onClick={()=>setCart([])} style={{...B,background:"#ffe4e4",color:"#ff6060",width:32,height:32,borderRadius:"50%",flexShrink:0,fontSize:"1rem"}}>🗑️</button>
              <button className="pill-btn" onClick={()=>setScreen("checkout")}
                style={{...B,flexShrink:0,background:C.pinkGrad,color:"#fff",borderRadius:"1.25rem",padding:".6rem 1rem",fontWeight:900,fontSize:".9rem",gap:".4rem",boxShadow:"0 4px 16px rgba(255,107,157,.4)"}}>
                🛒 {fmt(cartTotal)}
              </button>
            </div>
          )}
        </div>
      )}

      {/* ── CHECKOUT ── */}
      {screen==="checkout"&&(
        <CheckoutScreen cartItems={cart} adjustQty={adjustCartQty} payments={payments} onComplete={completeCheckout}/>
      )}

      {/* ── MODALS ── */}
      {variantTarget&&<VariantModal item={variantTarget} onConfirm={(item,sel,up)=>addToCart(item,sel,up)} onClose={()=>setVariantTarget(null)}/>}
      {showSettings&&<SettingsModal items={items} setItems={setItems} payments={payments} setPayments={setPayments} onClose={()=>setShowSettings(false)}/>}
      {showReport&&<SalesReport history={history} cancelRecord={cancelRecord} onClose={()=>setShowReport(false)}/>}
      {showCashDrawer&&<CashDrawer onClose={()=>setShowCashDrawer(false)}/>}

      {/* ── COMPLETED ── */}
      {screen==="complete"&&completed&&<Completed info={completed} onNext={nextOrder}/>}
    </div>
  );
}
