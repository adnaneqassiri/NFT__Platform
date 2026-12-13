import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { toast } from 'sonner';
import * as chain from '../services/blockchain';
const Context=createContext(null);
export const useWeb3=()=>useContext(Context);
export function Web3Provider({children}) {
  const [account,setAccount]=useState(null), [state,setState]=useState({items:[],refund:'0.0',hasRefund:false}), [error,setError]=useState(''), [loading,setLoading]=useState(true), [busy,setBusy]=useState(false), [lastTx,setLastTx]=useState('');
  const seq=useRef(0), locked=useRef(false), accountRef=useRef(null);
  const refresh=useCallback(async()=>{const ticket=++seq.current;try{const s=await chain.loadState(accountRef.current);if(ticket===seq.current){setState(s);setError('');}}catch(e){if(ticket===seq.current){setError(chain.errorText(e));setState({items:[],refund:'0.0',hasRefund:false});}}finally{if(ticket===seq.current)setLoading(false);}},[]);
  const sync=useCallback(async()=>{let a=null;try{a=await chain.connectedAccount();}catch{} accountRef.current=a;setAccount(a);setLastTx('');await refresh();},[refresh]);
  useEffect(()=>{void sync();const w=window.ethereum;w?.on?.('accountsChanged',sync);w?.on?.('chainChanged',sync);const timer=setInterval(refresh,5000);return()=>{clearInterval(timer);w?.removeListener?.('accountsChanged',sync);w?.removeListener?.('chainChanged',sync);seq.current++;};},[sync,refresh]);
  async function connect(){try{await chain.connectWallet();await sync();toast.success('Local development account connected');}catch(e){toast.error(chain.errorText(e));}}
  async function selectTestAccount(index){if(locked.current)return;try{await chain.selectDevelopmentAccount(index);await sync();toast.success('Local simulated account selected');}catch(e){toast.error(chain.errorText(e));}}
  async function run(action,...args){if(!accountRef.current){toast.error('Connect a local development account first');return {ok:false};}if(locked.current)return {ok:false};locked.current=true;setBusy(true);try{const result=await chain[action](accountRef.current,...args);if(result?.hash)setLastTx(result.hash);toast.success('Local transaction confirmed');await refresh();return {ok:true,result};}catch(e){toast.error(chain.errorText(e));await refresh();return {ok:false};}finally{locked.current=false;setBusy(false);}}
  return <Context.Provider value={{...state,account,error,loading,busy,lastTx,connect,selectTestAccount,refresh,run}}>{children}</Context.Provider>;
}
