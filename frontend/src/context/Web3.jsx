import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { toast } from 'sonner';
import * as chain from '../services/blockchain';
const Context=createContext(null);
export const useWeb3=()=>useContext(Context);
export function Web3Provider({children}) {
  const [connection,setConnection]=useState(null), [state,setState]=useState({items:[],refund:'0.0',hasRefund:false}), [error,setError]=useState(''), [loading,setLoading]=useState(true), [busy,setBusy]=useState(false), [lastTx,setLastTx]=useState('');
  const requests=useRef({refresh:0,connection:0}), locked=useRef(false), accountRef=useRef(null);
  const refresh=useCallback(async()=>{const ticket=++requests.current.refresh;try{const s=await chain.loadState(accountRef.current);if(ticket===requests.current.refresh){setState(s);setError('');}}catch(e){if(ticket===requests.current.refresh){setError(chain.errorText(e));setState({items:[],refund:'0.0',hasRefund:false});}}finally{if(ticket===requests.current.refresh)setLoading(false);}},[]);
  const sync=useCallback(async()=>{
    const ticket=++requests.current.connection;
    let currentConnection=null;
    try { currentConnection=await chain.getConnection(); } catch {}
    if(ticket!==requests.current.connection)return;
    accountRef.current=currentConnection?.account ?? null;
    setConnection(currentConnection);
    setLastTx('');
    await refresh();
  },[refresh]);
  useEffect(()=>{
    const activeRequests=requests.current;
    const w=window.ethereum;
    void sync();
    w?.on?.('accountsChanged',sync);
    w?.on?.('chainChanged',sync);
    const timer=setInterval(refresh,5000);
    return()=>{
      clearInterval(timer);
      w?.removeListener?.('accountsChanged',sync);
      w?.removeListener?.('chainChanged',sync);
      activeRequests.connection++;
      activeRequests.refresh++;
    };
  },[sync,refresh]);
  async function connect(){try{await chain.connectWallet();await sync();toast.success('External wallet connected');}catch(e){toast.error(chain.errorText(e));}}
  async function selectTestAccount(index){if(locked.current)return;try{await chain.selectDevelopmentAccount(index);await sync();toast.success('Local simulated account selected');}catch(e){toast.error(chain.errorText(e));}}
  async function run(action,...args){if(!accountRef.current){toast.error('Connect an account first');return {ok:false};}if(locked.current)return {ok:false};locked.current=true;setBusy(true);try{const result=await chain[action](accountRef.current,...args);if(result?.hash)setLastTx(result.hash);toast.success('Local transaction confirmed');await refresh();return {ok:true,result};}catch(e){toast.error(chain.errorText(e));await refresh();return {ok:false};}finally{locked.current=false;setBusy(false);}}
  return <Context.Provider value={{...state,account:connection?.account ?? null,connectionMode:connection?.mode,error,loading,busy,lastTx,connect,selectTestAccount,refresh,run}}>{children}</Context.Provider>;
}
