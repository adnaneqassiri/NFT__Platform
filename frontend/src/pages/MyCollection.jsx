import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, LayoutGrid } from 'lucide-react';
import { useWeb3 } from '../context/Web3';
import { same } from '../services/blockchain';
import { NFTCard } from '../components/UI';

export default function MyCollection() {
  const [filter,setFilter] = useState('all');
  const {items:allItems,account,refund,hasRefund,busy,run}=useWeb3();
  const items=allItems.filter(x=>same(x.ownerAddress,account));
  const shown=items.filter(x=>filter==='all' || (filter==='listed' ? x.mode!=='owned' : x.mode==='owned'));
  return <section className="section"><div className="section-head page-heading"><div><p className="eyebrow">YOUR SPACE</p><h1>My collection</h1><p className="muted">Manage your local artworks and listings.</p></div><Link className="btn btn-primary" to="/create"><Plus size={17}/> Create NFT</Link></div><div className="stats"><div className="panel"><small>Total artworks</small><strong>{items.length}</strong></div><div className="panel"><small>Active listings</small><strong>{items.filter(x=>x.mode!=='owned').length}</strong></div><div className="panel"><small>Available refunds</small><strong>{refund} test ETH</strong><button className="text-link" disabled={busy || !hasRefund || !account} onClick={()=>run('withdraw')}>Withdraw refund</button></div></div><div className="filters">{[['all','All'],['owned','Not listed'],['listed','Listed']].map(([v,l])=><button key={v} className={`filter ${filter===v?'selected':''}`} aria-pressed={filter===v} onClick={()=>setFilter(v)}>{l}</button>)}</div><div className="nft-grid">{shown.map(item=><NFTCard key={item.id} item={item}/>)}</div>{!shown.length&&<div className="empty"><LayoutGrid size={30}/> {account?'No artworks in this category.':'Connect a local development account to view your collection.'}</div>}</section>;
}
