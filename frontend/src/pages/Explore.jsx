import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search, Sparkles, ShieldCheck, Layers } from 'lucide-react';
import { useWeb3 } from '../context/Web3';
import { Artwork, NFTCard } from '../components/UI';

export default function Explore() {
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const {items:allItems,loading}=useWeb3();
  const featured=allItems.find(x=>x.mode!=='owned');
  const items = allItems.filter(x => x.mode !== 'owned' && (filter === 'all' || x.mode === filter) && `${x.name} ${x.creator} ${x.creatorAddress}`.toLowerCase().includes(query.toLowerCase().trim()));
  return <>
    <section className="hero"><div className="hero-copy"><div className="eyebrow"><Sparkles size={15}/> THE DIGITAL ART SPACE</div><h1>Discover art.<br/><span>Own the story.</span></h1><p>A decentralized space for creators and collectors. Discover digital artworks and explore transparent creator royalties in a local test environment.</p><div className="flex flex-wrap gap-3"><a href="#gallery" className="btn btn-primary">Explore artworks <ArrowRight size={17}/></a><Link to="/create" className="btn btn-outline">Create NFT</Link></div><div className="hero-features"><span><ShieldCheck size={16}/> ERC-721 / EIP-2981</span><span><Layers size={16}/> IPFS architecture</span></div></div><div className="hero-visual"><Artwork src={featured?.image || "/artworks/orbit.svg"} alt={featured?.name || "ArtChain illustration"}/><div className="hero-art-label"><span><small>{featured?'FEATURED ARTWORK':'ARTCHAIN ILLUSTRATION'}</small><strong>{featured?.name || 'Your next creation'}</strong></span><Link className="btn btn-outline" to={featured?`/nft/${featured.id}`:'/create'} aria-label="View featured artwork"><ArrowRight size={18}/></Link></div></div></section>
    <section id="gallery" className="section"><div className="section-head"><div><p className="eyebrow">THE GALLERY</p><h2>Explore artworks</h2><p className="muted">Artworks listed on the local blockchain.</p></div><label className="search"><Search size={18}/><input aria-label="Search artworks" placeholder="Search artworks..." value={query} onChange={e => setQuery(e.target.value)}/></label></div><div className="filters">{[['all','All artworks'],['fixed','Fixed price'],['auction','Auctions']].map(([v,label]) => <button key={v} className={`filter ${filter === v ? 'selected' : ''}`} onClick={() => setFilter(v)} aria-pressed={filter === v}>{label}</button>)}<span className="muted count">{items.length} artworks</span></div><div className="nft-grid">{items.map(item => <NFTCard key={item.id} item={item}/>)}</div>{!items.length && <div className="empty">{loading?'Loading artworks…':'No listed artworks yet. Create and list an NFT to begin.'}</div>}</section>
  </>;
}
