'use client';
import{useEffect,useState}from'react';
import{useParams,useRouter}from'next/navigation';
import DashboardLayout from'@/components/layout/dashboard-layout';
import{Coins,Users,Calendar,TrendingUp,ArrowLeft,Loader2,Gavel,BarChart2,Gift,CheckCircle,Clock}from'lucide-react';
import api from'@/lib/api';
interface Mb{id:string;nom:string;prenom:string;numeroMembre:string;}
interface Pt{id:string;membreId:string;membre:Mb;nombreParts:number;ordre:number;aBeneficie:boolean;interetsPrimairesAccumules:number;}
interface VT{id:string;acheteurId:string;tourOriginal:number;montantOffre:number;date:string;}
interface VI{id:string;vendeurId:string;acheteurId:string;montantInterets:number;montantOffre:number;interetsSecondaires:number;modalite:string;date:string;}
interface Ton{id:string;nom:string;type:string;montantCotisation:number;frequence:string;statut:string;cycleActuel:number;dateDebut:string;parts:Pt[];ventesTours:VT[];ventesInterets:VI[];toursGratuits:any[];}
const TB:Record<string,string>={CLASSIQUE_NON_VENDABLE:'bg-blue-100 text-blue-800',VENDABLE_ENCHERE:'bg-purple-100 text-purple-800',VENTE_INTERETS:'bg-purple-100 text-purple-800',HYBRIDE:'bg-purple-100 text-purple-800'};
const TL:Record<string,string>={CLASSIQUE_NON_VENDABLE:'Classique',VENDABLE_ENCHERE:'Enchères',VENTE_INTERETS:'Enchères',HYBRIDE:'Enchères'};
const FR:Record<string,string>={JOURNALIERE:'Journalière',HEBDOMADAIRE:'Hebdomadaire',MENSUELLE:'Mensuelle'};
const ST:Record<string,string>={ACTIVE:'Active',TERMINEE:'Terminée',SUSPENDUE:'Suspendue'};
const nm=(m?:Mb)=>m?`${m.prenom} ${m.nom}`:'—';
const fd=(d:string)=>new Date(d).toLocaleDateString('fr-FR',{day:'2-digit',month:'short',year:'numeric'});
const fm=(v:number)=>Number(v).toLocaleString('fr-FR')+' FCFA';
function ModalGratuit({pts,onClose,onSubmit,sub}:{pts:Pt[];onClose:()=>void;onSubmit:(id:string)=>void;sub:boolean}){
  const[id,setId]=useState('');
  return(<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"><div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl p-6 w-full max-w-md mx-4">
    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-2"><Gift className="w-5 h-5 text-green-500"/>Attribuer un tour gratuit</h3>
    <p className="text-sm text-gray-500 mb-2">Le membre recevra la cagnotte complète <strong>sans payer d'intérêts</strong>.</p>
    <select value={id} onChange={e=>setId(e.target.value)} className="w-full border border-gray-300 dark:border-gray-600 rounded-lg p-2 mb-4 bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
      <option value="">— Sélectionner —</option>
      {pts.map(p=><option key={p.membre.id} value={p.membre.id}>{p.membre.numeroMembre} — {nm(p.membre)}</option>)}
    </select>
    <div className="flex gap-3">
      <button onClick={onClose} className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">Annuler</button>
      <button onClick={()=>id&&onSubmit(id)} disabled={!id||sub} className="flex-1 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50 flex items-center justify-center gap-2">
        {sub?<Loader2 className="w-4 h-4 animate-spin"/>:<Gift className="w-4 h-4"/>}Attribuer
      </button>
    </div>
  </div></div>);
}
export default function TontineDetailsPage(){
  const params=useParams();const router=useRouter();
  const[ton,setTon]=useState<Ton|null>(null);
  const[loading,setLoading]=useState(true);
  const[err,setErr]=useState<string|null>(null);
  const[tab,setTab]=useState<'tours'|'interets'>('tours');
  const[showG,setShowG]=useState(false);
  const[subG,setSubG]=useState(false);
  useEffect(()=>{if(params.id)load();},[params.id]);
  const load=async()=>{
    try{setLoading(true);setErr(null);
      const r=await api.get(`/tontines/${params.id}`);
      const d=r.data;if(!d.parts&&d.participants)d.parts=d.participants;setTon(d);
    }catch(e:any){setErr(e.response?.data?.message||'Erreur');}finally{setLoading(false);}
  };
  const handleG=async(bid:string)=>{
    setSubG(true);
    try{await api.post(`/tontines/${params.id}/tour-gratuit`,{beneficiaireId:bid});setShowG(false);load();}
    catch(e:any){alert(e.response?.data?.message||'Erreur');}finally{setSubG(false);}
  };
  if(loading)return<DashboardLayout><div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-green-500"/></div></DashboardLayout>;
  if(err||!ton)return(<DashboardLayout><div className="space-y-4 max-w-2xl mx-auto mt-8">
    <button onClick={()=>router.push('/tontines')} className="flex items-center gap-2 text-gray-600 hover:text-gray-900"><ArrowLeft className="w-5 h-5"/>Retour</button>
    <div className="bg-red-50 border border-red-200 rounded-xl p-4"><p className="text-red-800">{err||'Tontine introuvable'}</p></div>
  </div></DashboardLayout>);
  const pts=ton.parts||[];
  const total=pts.reduce((s,p)=>s+p.nombreParts,0);
  const isE=ton.type!=='CLASSIQUE_NON_VENDABLE';
  const isC=ton.type==='CLASSIQUE_NON_VENDABLE';
  const cag=isC?ton.montantCotisation*total:ton.montantCotisation;
  const proch=pts.find(p=>!p.aBeneficie);
  return(<DashboardLayout><div className="space-y-6 pb-10">
    <div className="flex items-center justify-between">
      <button onClick={()=>router.push('/tontines')} className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"><ArrowLeft className="w-5 h-5"/><span>Retour aux tontines</span></button>
      <span className={`px-3 py-1 text-sm font-semibold rounded-full ${TB[ton.type]||'bg-gray-100 text-gray-700'}`}>{TL[ton.type]||ton.type}</span>
    </div>
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
      <div className="flex items-center gap-4 mb-6">
        <div className="w-14 h-14 bg-gradient-to-br from-green-500 to-orange-500 rounded-xl flex items-center justify-center shrink-0"><Coins className="w-7 h-7 text-white"/></div>
        <div><h1 className="text-2xl font-bold text-gray-900 dark:text-white">{ton.nom}</h1>
          <p className="text-sm text-gray-500">Depuis le {fd(ton.dateDebut)}{isC?` · ${FR[ton.frequence]||ton.frequence}`:''}</p>
        </div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4"><p className="text-xs text-green-700 font-medium uppercase mb-1">{isC?'Cotisation/membre':'Cagnotte aux enchères'}</p><p className="text-lg font-bold text-green-900 dark:text-green-300">{fm(ton.montantCotisation)}</p></div>
        <div className="bg-orange-50 dark:bg-orange-900/20 rounded-lg p-4"><p className="text-xs text-orange-700 font-medium uppercase mb-1">Participants</p><p className="text-lg font-bold text-orange-900 dark:text-orange-300">{pts.length}</p></div>
        {isC&&<div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-4"><p className="text-xs text-purple-700 font-medium uppercase mb-1">Cagnotte totale</p><p className="text-lg font-bold text-purple-900 dark:text-purple-300">{fm(cag)}</p></div>}
        {isE&&<div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-4"><p className="text-xs text-purple-700 font-medium uppercase mb-1">Tours vendus</p><p className="text-lg font-bold text-purple-900 dark:text-purple-300">{ton.ventesTours?.length||0}</p></div>}
        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4"><p className="text-xs text-blue-700 font-medium uppercase mb-1">Cycle</p><p className="text-lg font-bold text-blue-900 dark:text-blue-300">#{ton.cycleActuel} · {ST[ton.statut]||ton.statut}</p></div>
      </div>
    </div>
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
      <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-4"><Users className="w-5 h-5 text-orange-500"/>{isE?'Membres éligibles aux enchères':'Participants'}</h2>
      <div className="overflow-x-auto"><table className="w-full text-sm">
        <thead><tr className="bg-gray-50 dark:bg-gray-700 text-xs uppercase text-gray-500">
          {isC&&<th className="px-4 py-3 text-left">Ordre</th>}
          <th className="px-4 py-3 text-left">Membre</th>
          {isC&&<th className="px-4 py-3 text-center">Parts</th>}
          {isC&&<th className="px-4 py-3 text-right">Montant/tour</th>}
          {isC&&<th className="px-4 py-3 text-center">Statut</th>}
        </tr></thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
          {[...pts].sort((a,b)=>a.ordre-b.ordre).map(p=>(
            <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/40">
              {isC&&<td className="px-4 py-3 font-bold text-gray-900 dark:text-white">#{p.ordre}</td>}
              <td className="px-4 py-3"><div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-green-400 to-orange-400 flex items-center justify-center text-white text-xs font-bold">{p.membre.prenom?.charAt(0)}{p.membre.nom?.charAt(0)}</div>
                <div><p className="font-medium text-gray-900 dark:text-white">{nm(p.membre)}</p><p className="text-xs text-gray-500">{p.membre.numeroMembre}</p></div>
              </div></td>
              {isC&&<td className="px-4 py-3 text-center">{p.nombreParts}</td>}
              {isC&&<td className="px-4 py-3 text-right font-semibold">{fm(ton.montantCotisation*p.nombreParts)}</td>}
              {isC&&<td className="px-4 py-3 text-center">{p.aBeneficie?<span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs"><CheckCircle className="w-3 h-3"/>Bénéficié</span>:<span className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 text-gray-600 rounded-full text-xs"><Clock className="w-3 h-3"/>En attente</span>}</td>}
            </tr>
          ))}
        </tbody>
        {isC&&<tfoot><tr className="bg-gray-50 dark:bg-gray-700 font-bold"><td className="px-4 py-3" colSpan={2}>Total</td><td className="px-4 py-3 text-center">{total}</td><td className="px-4 py-3 text-right">{fm(cag)}</td><td/></tr></tfoot>}
      </table></div>
    </div>
    {isE&&(<>
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-4"><Gavel className="w-5 h-5 text-purple-500"/>Comment ça marche</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-4 border-l-4 border-purple-400"><p className="text-xs font-bold text-purple-600 uppercase mb-1">🔨 Vente du tour</p><p className="text-sm text-gray-700 dark:text-gray-300">La cagnotte ({fm(cag)}) est mise aux enchères. Un membre fait une offre inférieure à la cagnotte. La différence = intérêts pour l'association.</p></div>
          <div className="bg-indigo-50 dark:bg-indigo-900/20 rounded-lg p-4 border-l-4 border-indigo-400"><p className="text-xs font-bold text-indigo-600 uppercase mb-1">📈 Vente des intérêts</p><p className="text-sm text-gray-700 dark:text-gray-300">Si les intérêts sont conséquents, ils peuvent être revendus aux enchères en lot unique ou en plusieurs parts (multi-parts).</p></div>
          <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4 border-l-4 border-green-400"><p className="text-xs font-bold text-green-600 uppercase mb-1">🎁 Tour gratuit</p><p className="text-sm text-gray-700 dark:text-gray-300">L'association peut décider d'offrir la cagnotte à un membre sans qu'il paie d'intérêts.</p></div>
        </div>
      </div>
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Actions disponibles</h2>
        <p className="text-sm text-gray-500 mb-4">Cagnotte disponible : <strong className="text-purple-700 dark:text-purple-400">{fm(cag)}</strong></p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button onClick={()=>router.push(`/tontines/${params.id}/vendre-tour`)} className="flex flex-col items-center gap-3 p-5 bg-gradient-to-br from-purple-500 to-purple-700 text-white rounded-xl hover:shadow-lg hover:scale-[1.02] transition-all"><Gavel className="w-8 h-8"/><div className="text-center"><p className="font-bold">Vendre aux Enchères</p><p className="text-xs text-purple-200 mt-1">Lot unique ou multi-parts</p></div></button>
          <button onClick={()=>router.push(`/tontines/${params.id}/vendre-interets`)} className="flex flex-col items-center gap-3 p-5 bg-gradient-to-br from-indigo-500 to-indigo-700 text-white rounded-xl hover:shadow-lg hover:scale-[1.02] transition-all"><BarChart2 className="w-8 h-8"/><div className="text-center"><p className="font-bold">Vendre les Intérêts</p><p className="text-xs text-indigo-200 mt-1">Mettre les intérêts aux enchères</p></div></button>
          <button onClick={()=>setShowG(true)} className="flex flex-col items-center gap-3 p-5 bg-gradient-to-br from-green-500 to-green-700 text-white rounded-xl hover:shadow-lg hover:scale-[1.02] transition-all"><Gift className="w-8 h-8"/><div className="text-center"><p className="font-bold">Tour Gratuit</p><p className="text-xs text-green-200 mt-1">Offrir sans intérêts</p></div></button>
        </div>
      </div>
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-4"><TrendingUp className="w-5 h-5 text-indigo-500"/>Historique des enchères</h2>
        <div className="flex gap-2 mb-4 border-b border-gray-200 dark:border-gray-700">
          <button onClick={()=>setTab('tours')} className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${tab==='tours'?'border-purple-500 text-purple-600':'border-transparent text-gray-500 hover:text-gray-700'}`}>Tours vendus ({ton.ventesTours?.length||0})</button>
          <button onClick={()=>setTab('interets')} className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${tab==='interets'?'border-indigo-500 text-indigo-600':'border-transparent text-gray-500 hover:text-gray-700'}`}>Intérêts vendus ({ton.ventesInterets?.length||0})</button>
        </div>
        {tab==='tours'&&((ton.ventesTours||[]).length===0?<p className="text-sm text-gray-500 text-center py-6">Aucun tour vendu pour l'instant.</p>:<div className="space-y-3">{ton.ventesTours.map(v=>{const a=pts.find(p=>p.membreId===v.acheteurId);return<div key={v.id} className="flex items-center justify-between p-4 bg-purple-50 dark:bg-purple-900/10 rounded-lg border border-purple-100 dark:border-purple-800"><div><p className="text-sm font-semibold text-gray-900 dark:text-white">Tour #{v.tourOriginal} → {a?nm(a.membre):v.acheteurId}</p><p className="text-xs text-gray-500">{fd(v.date)}</p></div><div className="text-right"><p className="text-sm font-bold text-purple-700">Offre : {fm(Number(v.montantOffre))}</p><p className="text-xs text-green-600">Intérêts : {fm(Math.max(0,cag-Number(v.montantOffre)))}</p></div></div>;})}</div>)}
        {tab==='interets'&&((ton.ventesInterets||[]).length===0?<p className="text-sm text-gray-500 text-center py-6">Aucun intérêt vendu pour l'instant.</p>:<div className="space-y-3">{ton.ventesInterets.map(v=>{const vd=pts.find(p=>p.membreId===v.vendeurId);const ac=pts.find(p=>p.membreId===v.acheteurId);return<div key={v.id} className="flex items-center justify-between p-4 bg-indigo-50 dark:bg-indigo-900/10 rounded-lg border border-indigo-100 dark:border-indigo-800"><div><p className="text-sm font-semibold text-gray-900 dark:text-white">{vd?nm(vd.membre):v.vendeurId} → {ac?nm(ac.membre):v.acheteurId}</p><p className="text-xs text-gray-500">{fd(v.date)} · {v.modalite==='LOT_UNIQUE'?'Lot unique':'Multi-parts'}</p></div><div className="text-right"><p className="text-sm font-bold text-indigo-700">Offre : {fm(Number(v.montantOffre))}</p><p className="text-xs text-green-600">Intérêts sec. : {fm(Number(v.interetsSecondaires))}</p></div></div>;})}</div>)}
      </div>
    </>)}
    {isC&&(<div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
      <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Distribution de la cagnotte</h2>
      {proch&&<div className="mb-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg flex items-center gap-3"><div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold text-sm">#{proch.ordre}</div><div><p className="text-sm font-semibold text-blue-900 dark:text-blue-200">Prochain bénéficiaire</p><p className="font-bold text-blue-800 dark:text-blue-300">{nm(proch.membre)}</p></div><div className="ml-auto text-right"><p className="text-xs text-blue-600">Montant à recevoir</p><p className="text-lg font-bold text-blue-800 dark:text-blue-300">{fm(cag)}</p></div></div>}
      <button onClick={()=>router.push(`/tontines/${params.id}/distribuer`)} className="flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-green-500 to-orange-500 text-white rounded-lg hover:shadow-lg font-medium"><TrendingUp className="w-5 h-5"/>Distribuer la cagnotte</button>
    </div>)}
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
      <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Collecte des cotisations</h2>
      <button onClick={()=>router.push(`/tontines/${params.id}/collecter`)} className="flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-green-500 to-orange-500 text-white rounded-lg hover:shadow-lg font-medium"><Calendar className="w-5 h-5"/>Collecter les cotisations</button>
    </div>
  </div>
  {showG&&<ModalGratuit pts={pts} onClose={()=>setShowG(false)} onSubmit={handleG} sub={subG}/>}
  </DashboardLayout>);
}
