import { useEffect, useState } from 'react';
import { UploadCloud, ImagePlus, Info } from 'lucide-react';
import { toast } from 'sonner';
import { Artwork } from '../components/UI';
import { useWeb3 } from '../context/Web3';
import { useNavigate } from 'react-router-dom';

export default function CreateNFT() {
  const {run,busy,account}=useWeb3();
  const navigate=useNavigate();
  const [name,setName] = useState('');
  const [description,setDescription] = useState('');
  const [royalty,setRoyalty] = useState('5');
  const [file,setFile] = useState(null);
  const [preview,setPreview] = useState('');
  useEffect(() => { if (!file) {setPreview(''); return;} const url = URL.createObjectURL(file); setPreview(url); return () => URL.revokeObjectURL(url); }, [file]);
  function choose(e) { const f = e.target.files?.[0]; if (!f) return; if (!['image/png','image/jpeg','image/webp'].includes(f.type) || f.size > 10*1024*1024) {toast.error('Choose a PNG, JPG or WebP image up to 10 MB.'); e.target.value=''; setFile(null); return;} setFile(f); }
  async function submit(e) { e.preventDefault(); if (!name.trim() || !file || royalty === '' || Number(royalty)<0 || Number(royalty)>10) return toast.error('Complete the required fields.'); const {ok,result}=await run('mint',{name,description,royalty,image:file}); if(ok) navigate(result?`/nft/${result}`:'/collection'); }
  return <section className="section"><div className="page-heading"><p className="eyebrow">CREATOR STUDIO</p><h1>Create a new NFT</h1><p className="muted">Prepare your artwork and its metadata.</p></div><div className="form-grid"><form className="panel form" onSubmit={submit}><h2>Artwork information</h2><label className="field">Artwork file <span className="muted">(required)</span><span className="upload-zone"><UploadCloud size={32}/><strong>{file ? file.name : 'Choose an image'}</strong><small>PNG, JPG, WebP · Max 10 MB</small><input type="file" accept="image/png,image/jpeg,image/webp" onChange={choose}/></span></label><label className="field">Name<input required maxLength={100} value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Cosmic Horizon"/></label><label className="field">Description<textarea rows={5} maxLength={1000} value={description} onChange={e=>setDescription(e.target.value)} placeholder="Describe your artwork..."/></label><label className="field">Creator royalty (%)<input type="number" min="0" max="10" step="0.01" required value={royalty} onChange={e=>setRoyalty(e.target.value)}/></label><p className="notice"><Info size={17}/> The prototype supports royalties from 0 to 10%.</p><button className="btn btn-primary w-full" type="submit" disabled={busy || !account}><ImagePlus size={18}/> {busy?'Processing…':'Create NFT'}</button></form><aside className="panel preview-panel"><p className="eyebrow">LIVE PREVIEW</p><Artwork src={preview} alt="Your selected artwork"/><h2>{name.trim() || 'Untitled artwork'}</h2><p className="muted break-words">{description || 'Your description will appear here.'}</p><div className="card-bottom"><span className="muted">Creator royalty</span><strong>{royalty || 0}%</strong></div><p className="notice"><Info size={17}/> Image and metadata are stored on local IPFS before minting. Connect a test account to continue.</p></aside></div></section>;
}
