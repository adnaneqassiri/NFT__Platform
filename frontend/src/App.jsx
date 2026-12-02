import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { Toaster } from 'sonner';
import { FlaskConical } from 'lucide-react';
import { Navbar } from './components/UI';
import Explore from './pages/Explore';
import CreateNFT from './pages/CreateNFT';
import NFTDetails from './pages/NFTDetails';
import MyCollection from './pages/MyCollection';

export default function App() {
  return <BrowserRouter><Navbar/><main className="container"><div className="demo-banner"><FlaskConical size={15}/> DESIGN PREVIEW <span>Sample data · Local test environment only · No transactions</span></div><Routes><Route path="/" element={<Explore/>}/><Route path="/create" element={<CreateNFT/>}/><Route path="/nft/:id" element={<NFTDetails/>}/><Route path="/collection" element={<MyCollection/>}/><Route path="*" element={<div className="empty">Page not found. <Link to="/">Back to explore</Link></div>}/></Routes></main><footer className="footer"><span>ArtChain © 2026 · Academic project</span><span>Ethereum · IPFS · ERC-721</span></footer><Toaster theme="dark" position="bottom-right" richColors/></BrowserRouter>;
}
