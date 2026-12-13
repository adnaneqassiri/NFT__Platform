import { BrowserProvider, JsonRpcProvider, Contract, formatEther, parseEther, ZeroAddress } from 'ethers';
import deployment from '../contracts/deployment.json';
import { fetchNFTMetadata, ipfsToHttp, uploadNFTMetadata } from './ipfs.js';

const RPC = 'http://127.0.0.1:8545';
const CHAIN = 31337n;
const local = new JsonRpcProvider(RPC, 31337, { cacheTimeout: -1 });
const NFT_ABI = [
  'function nextTokenId() view returns (uint256)',
  'function ownerOf(uint256) view returns (address)',
  'function getCreator(uint256) view returns (address)',
  'function tokenURI(uint256) view returns (string)',
  'function royaltyInfo(uint256,uint256) view returns (address,uint256)',
  'function mintNFT(string,uint96) returns (uint256)',
  'function approve(address,uint256)',
  'event NFTMinted(uint256 indexed tokenId,address indexed creator,string metadataURI,uint96 royaltyBps)'
];
const MARKET_ABI = [
  'function nft() view returns (address)',
  'function listings(uint256) view returns (address seller,uint256 price,bool active)',
  'function auctions(uint256) view returns (address seller,uint256 startingPrice,uint256 highestBid,address highestBidder,uint256 endTime,bool active)',
  'function pendingReturns(address) view returns (uint256)',
  'function listNFT(uint256,uint256)', 'function buyNFT(uint256) payable',
  'function cancelListing(uint256)', 'function createAuction(uint256,uint256,uint256)',
  'function placeBid(uint256) payable', 'function endAuction(uint256)', 'function withdrawRefund()',
  'event NFTSold(uint256 indexed tokenId,address indexed seller,address indexed buyer,uint256 price,uint256 royaltyAmount)',
  'event AuctionEnded(uint256 indexed tokenId,address indexed winner,uint256 finalPrice,uint256 royaltyAmount)'
];
export const same = (a,b) => Boolean(a && b && a.toLowerCase() === b.toLowerCase());
export const short = a => a ? `${a.slice(0,6)}…${a.slice(-4)}` : 'Not connected';
export const errorText = e => e?.reason || e?.shortMessage || e?.message || 'Operation failed';
function contracts(runner) {
  if (!deployment.nft || !deployment.marketplace) throw new Error('Deploy the local contracts first.');
  return { nft: new Contract(deployment.nft,NFT_ABI,runner), market: new Contract(deployment.marketplace,MARKET_ABI,runner) };
}
async function checkedLocal() {
  const c = contracts(local);
  if ((await local.getNetwork()).chainId !== CHAIN) throw new Error('Incorrect local network.');
  const [n,m] = await Promise.all([local.getCode(deployment.nft),local.getCode(deployment.marketplace)]);
  if (n==='0x' || m==='0x') throw new Error('Contracts not deployed. Run the deployment script.');
  if (!same(await c.market.nft(),deployment.nft)) throw new Error('Deployment mismatch.');
  return c;
}
function wallet() { if (!window.ethereum) throw new Error('A development wallet extension is required.'); return window.ethereum; }
async function localWalletAccount() {
  const w = wallet();
  if (BigInt(await w.request({method:'eth_chainId'})) !== CHAIN) throw new Error('Select Hardhat Local (31337).');
  const accounts = await w.request({method:'eth_accounts'});
  if (!accounts.length) throw new Error('Connect a local development account.');
  const dev = await local.send('eth_accounts',[]);
  if (!dev.some(a=>same(a,accounts[0]))) throw new Error('Only accounts provided by the local development node are accepted.');
  await checkedLocal();
  const block = await local.send('eth_getBlockByNumber',['latest',false]);
  const other = await w.request({method:'eth_getBlockByNumber',params:[block.number,false]});
  if (!other || other.hash !== block.hash) throw new Error('Wallet is not connected to the same local chain.');
  return accounts[0];
}
let developmentAccount = null;
export async function selectDevelopmentAccount(index) {
  if (!Number.isInteger(index) || index < 0 || index > 2) throw new Error('Invalid development account.');
  await checkedLocal();
  const accounts = await local.send('eth_accounts', []);
  if (!accounts[index]) throw new Error('Local account unavailable.');
  developmentAccount = accounts[index];
  return developmentAccount;
}
export async function getConnection() {
  const account = developmentAccount;
  if (account) {
    await checkedLocal();
    const accounts = await local.send('eth_accounts', []);
    if (!accounts.some(a => same(a, account))) throw new Error('Local account unavailable.');
    return { account, mode: 'local' };
  }
  return { account: await localWalletAccount(), mode: 'external' };
}
export async function connectWallet() {
  const w = wallet();
  if (BigInt(await w.request({method:'eth_chainId'})) !== CHAIN) throw new Error('Select Hardhat Local (31337) in the wallet first.');
  await w.request({method:'eth_requestAccounts'});
  const account = await localWalletAccount();
  developmentAccount = null;
  return account;
}
async function writable(expected) {
  const { account, mode } = await getConnection();
  if (!same(expected,account)) throw new Error('Account changed; retry the action.');
  if (mode === 'local') return { ...contracts(await local.getSigner(account)), account };
  const provider = new BrowserProvider(wallet());
  return { ...contracts(await provider.getSigner(account)), account };
}
export async function loadState(account) {
  const {nft,market} = await checkedLocal();
  const next = Number(await nft.nextTokenId());
  const items = await Promise.all(Array.from({length:next-1},(_,i)=>i+1).map(async id=>{
    const [owner,creator,uri,royalty,listing,auction] = await Promise.all([
      nft.ownerOf(id),nft.getCreator(id),nft.tokenURI(id),nft.royaltyInfo(id,10000n),market.listings(id),market.auctions(id)
    ]);
    let metadata = {}, image = '', metadataError = false;
    try { metadata = await fetchNFTMetadata(uri); image = ipfsToHttp(metadata.image); } catch { metadataError = true; }
    const mode = listing.active ? 'fixed' : auction.active ? 'auction' : 'owned';
    const seller = listing.active ? listing.seller : auction.active ? auction.seller : owner;
    return { id:String(id), name:typeof metadata.name==='string'?metadata.name:`NFT #${id}`, description:typeof metadata.description==='string'?metadata.description:'', image, uri, metadataError, creator:short(creator), creatorAddress:creator, owner:short(seller), ownerAddress:seller, chainOwner:owner, royalty:Number(royalty[1])/100, mode, price:listing.active?formatEther(listing.price):auction.active?formatEther(auction.startingPrice):null, highestBid:auction.active && auction.highestBid>0n?formatEther(auction.highestBid):null, endTime:Number(auction.endTime), highestBidder:auction.highestBidder===ZeroAddress?null:auction.highestBidder };
  }));
  const refund = account ? await market.pendingReturns(account) : 0n;
  return { items, refund:formatEther(refund), hasRefund:refund>0n };
}
async function wait(tx) { const r=await tx.wait(); if (!r || r.status!==1) throw new Error('Transaction not confirmed'); return r; }
function amount(value) { const v=parseEther(String(value)); if(v<=0n) throw new Error('Amount must be positive'); return v; }
export async function mint(account, data) {
  const bps = Math.round(Number(data.royalty)*100);
  if (!Number.isInteger(bps)||bps<0||bps>1000) throw new Error('Invalid royalty');
  await writable(account);
  const result=await uploadNFTMetadata({name:data.name,description:data.description,image:data.image});
  const {nft}=await writable(account);
  const receipt=await wait(await nft.mintNFT(result.metadataURI,bps));
  for(const log of receipt.logs) { if(!same(log.address,deployment.nft)) continue; try {const e=nft.interface.parseLog(log);if(e?.name==='NFTMinted') return e.args.tokenId.toString();} catch {} }
  return null;
}
export async function list(account,id,mode,price,duration) {
  const p=amount(price); const d=Number(duration);
  if(mode==='auction' && (!Number.isSafeInteger(d)||d<=0)) throw new Error('Invalid duration');
  const {nft}=await writable(account);
  await wait(await nft.approve(deployment.marketplace,id));
  const {market}=await writable(account);
  return wait(mode==='auction'?await market.createAuction(id,p,d):await market.listNFT(id,p));
}
export async function buy(account,id) {const {market}=await writable(account);const l=await market.listings(id);if(!l.active) throw new Error('Listing is inactive');return wait(await market.buyNFT(id,{value:l.price}));}
export async function bid(account,id,value) {const {market}=await writable(account);return wait(await market.placeBid(id,{value:amount(value)}));}
export async function cancel(account,id) {const {market}=await writable(account);return wait(await market.cancelListing(id));}
export async function finalize(account,id) {const {market}=await writable(account);return wait(await market.endAuction(id));}
export async function withdraw(account) {const {market}=await writable(account);return wait(await market.withdrawRefund());}
