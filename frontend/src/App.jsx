import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { Toaster } from 'sonner';
import { FlaskConical } from 'lucide-react';
import { Web3Provider, useWeb3 } from './context/Web3';
import { Navbar } from './components/UI';
import Explore from './pages/Explore';
import CreateNFT from './pages/CreateNFT';
import NFTDetails from './pages/NFTDetails';
import MyCollection from './pages/MyCollection';

export default function App(){ return <Web3Provider><Shell/></Web3Provider>; }
function Shell() {
  const {error,loading,lastTx,refresh}=useWeb3();
  return <BrowserRouter><Navbar/><main className="container"><div className="demo-banner"><FlaskConical size={15}/> LOCAL TEST NETWORK <span>Hardhat · Chain 31337 · Test ETH only</span></div>{error && <div className="notice" role="alert">{error} <button className="text-link" onClick={refresh}>Retry</button></div>}{loading && <p className="notice">Loading local blockchain…</p>}{lastTx && <p className="notice break-all">Last confirmed transaction: {lastTx}</p>}<Routes><Route path="/" element={<Explore/>}/><Route path="/create" element={<CreateNFT/>}/><Route path="/nft/:id" element={<NFTDetails/>}/><Route path="/collection" element={<MyCollection/>}/><Route path="*" element={<div className="empty">Page not found. <Link to="/">Back to explore</Link></div>}/></Routes></main><footer className="footer"><span>ArtChain © 2026 · Academic project</span><span>Ethereum · IPFS · ERC-721</span></footer><Toaster theme="dark" position="bottom-right" richColors/></BrowserRouter>;
}
