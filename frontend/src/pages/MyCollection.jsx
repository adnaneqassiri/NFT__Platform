import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, LayoutGrid } from 'lucide-react';
import { demoAccount, demoItems } from '../data/demo';
import { NFTCard, previewAction } from '../components/UI';

export default function MyCollection() {
  const [filter,setFilter] = useState('all');
  const items=demoItems.filter(x=>x.owner===demoAccount);
  const shown=items.filter(x=>filter==='all' || (filter==='listed' ? x.mode!=='owned' : x.mode==='owned'));
  return <section className="section"><div className="section-head page-heading"><div><p className="eyebrow">YOUR SPACE</p><h1>My collection</h1><p className="muted">Manage your sample artworks and listings.</p></div><Link className="btn btn-primary" to="/create"><Plus size={17}/> Create NFT</Link></div><div className="stats"><div className="panel"><small>Total artworks</small><strong>{items.length}</strong></div><div className="panel"><small>Active listings</small><strong>{items.filter(x=>x.mode!=='owned').length}</strong></div><div className="panel"><small>Demo refunds</small><strong>0 test ETH</strong><button className="text-link" onClick={previewAction}>Preview refund action</button></div></div><div className="filters">{[['all','All'],['owned','Not listed'],['listed','Listed']].map(([v,l])=><button key={v} className={`filter ${filter===v?'selected':''}`} aria-pressed={filter===v} onClick={()=>setFilter(v)}>{l}</button>)}</div><div className="nft-grid">{shown.map(item=><NFTCard key={item.id} item={item}/>)}</div>{!shown.length&&<div className="empty"><LayoutGrid size={30}/> No artworks in this category.</div>}</section>;
}
