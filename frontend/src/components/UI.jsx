import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ArrowUpRight, Clock3, Hexagon, Wallet, Compass, Plus, LayoutGrid, ImageOff } from 'lucide-react';
import { motion } from 'framer-motion';
import { useWeb3 } from '../context/Web3';
import { short } from '../services/blockchain';

export function Artwork({ src, alt, className = '' }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  if (!src || failed) return <div className={`art-fallback ${className}`}><ImageOff size={32}/></div>;
  return <img className={`artwork ${className}`} src={src} alt={alt} onError={() => setFailed(true)} />;
}
export function Navbar() {
  const {account,connectionMode,connect,selectTestAccount,busy}=useWeb3();
  return <header className="nav-shell"><div className="nav-inner">
    <Link to="/" className="brand"><span className="brand-mark"><Hexagon size={25}/></span> Art<span>Chain</span></Link>
    <nav aria-label="Main navigation" className="nav-links">
      <NavLink to="/" end><Compass size={17}/> Explore</NavLink>
      <NavLink to="/create"><Plus size={17}/> Create</NavLink>
      <NavLink to="/collection"><LayoutGrid size={17}/> My Collection</NavLink>
    </nav>
    <div className="flex flex-wrap items-center gap-2">
      <select aria-label="Select a simulated Hardhat account" className="btn btn-outline" style={{background:'#18181b',color:'#fafafa'}} value="" disabled={busy} onChange={e=>{if(e.target.value!=='')void selectTestAccount(Number(e.target.value));}}>
        <option value="">{connectionMode==='local'?`Test account: ${short(account)}`:'Choose test account'}</option>
        <option value="0">Artist — local #0</option>
        <option value="1">Buyer 1 — local #1</option>
        <option value="2">Buyer 2 — local #2</option>
      </select>
      <button className="btn btn-outline" onClick={connect} disabled={busy}><Wallet size={17}/> <span>{connectionMode==='external'?`External wallet: ${short(account)}`:'External wallet'}</span></button>
    </div>
  </div></header>;
}
export function Countdown({ endTime }) {
  const [now, setNow] = useState(() => Math.floor(Date.now()/1000));
  useEffect(() => { const t = setInterval(() => setNow(Math.floor(Date.now()/1000)), 1000); return () => clearInterval(t); }, []);
  const left = Math.max(0, Number(endTime) - now);
  const fmt = (n) => String(n).padStart(2, '0');
  return <span className="countdown"><Clock3 size={15}/>{left ? `${fmt(Math.floor(left/3600))}:${fmt(Math.floor(left%3600/60))}:${fmt(left%60)}` : 'Ended'}</span>;
}
export function Status({ mode }) {
  return <span className={`status status-${mode}`}>{({ fixed:'Fixed price', auction:'Auction', owned:'Not listed' })[mode] ?? 'Unlisted'}</span>;
}
export function NFTCard({ item }) {
  return <motion.article className="nft-card" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .25 }}>
    <Link to={`/nft/${item.id}`} className="card-art"><Artwork src={item.image} alt={item.name}/><Status mode={item.mode}/></Link>
    <div className="card-body"><div className="flex items-start justify-between gap-2"><div><Link to={`/nft/${item.id}`} className="card-title">{item.name}</Link><p className="muted text-sm mt-1">By {item.creator}</p></div><span className="muted text-xs">#{item.id}</span></div>
    <div className="card-bottom"><div><p className="muted text-xs">{item.mode === 'auction' ? (item.highestBid ? 'Highest offer' : 'Starting price') : item.mode === 'fixed' ? 'Price' : 'Status'}</p><strong>{item.price ? `${item.highestBid || item.price} test ETH` : 'In collection'}</strong></div>{item.mode === 'auction' && <Countdown endTime={item.endTime}/>}</div>
    <Link className="btn btn-outline w-full" to={`/nft/${item.id}`}>View details <ArrowUpRight size={15}/></Link></div>
  </motion.article>;
}
