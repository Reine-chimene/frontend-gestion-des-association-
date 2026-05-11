'use client';

import DashboardLayout from '@/components/layout/dashboard-layout';
import { Coins, Plus, Loader2, X, Users, Gavel, TrendingUp } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';

interface Tontine {
  id: string; nom: string; type: string; montantCotisation: number;
  frequence: string; statut: string; cycleActuel: number; dateDebut: string;
  parts: Array<{ id: string; membreId: string; membre: { nom: string; prenom: string }; nombreParts: number; ordre: number; }>;
}
interface Membre { id: string; nom: string; prenom: string; numeroMembre: string; statut: string; }
interface Participant { membreId: string; nombreParts: number; ordre: number; }

type TontineType = 'CLASSIQUE_NON_VENDABLE' | 'VENDABLE_ENCHERE';
type FrequenceType = 'JOURNALIERE' | 'HEBDOMADAIRE' | 'MENSUELLE';

const TYPE_INFO = {
  CLASSIQUE_NON_VENDABLE: {
    label: 'Tontine Classique',
    icon: Users,
    color: 'blue',
    description: 'Chaque membre cotise à chaque séance. La cagnotte est remise à tour de rôle selon un ordre fixe défini à l\'avance.',
    showFrequence: true,
    showOrdre: true,
    fieldLabel: 'Montant de cotisation par membre (FCFA)',
    fieldHint: 'Chaque membre verse ce montant à chaque séance.',
  },
  VENDABLE_ENCHERE: {
    label: 'Tontine aux Enchères',
    icon: Gavel,
    color: 'purple',
    description: 'La cagnotte de l\'association est mise aux enchères. Les membres font des offres — le plus offrant remporte le tour et paie les intérêts.',
    showFrequence: false,
    showOrdre: false,
    fieldLabel: 'Montant de la cagnotte (FCFA)',
    fieldHint: 'Montant total de la cagnotte mise aux enchères (argent de l\'association).',
  },
};

const TYPE_COLORS: Record<string, string> = {
  CLASSIQUE_NON_VENDABLE: 'bg-blue-100 text-blue-800',
  VENDABLE_ENCHERE: 'bg-purple-100 text-purple-800',
  VENTE_INTERETS: 'bg-purple-100 text-purple-800',
  HYBRIDE: 'bg-purple-100 text-purple-800',
};

const TYPE_LABELS: Record<string, string> = {
  CLASSIQUE_NON_VENDABLE: 'Classique',
  VENDABLE_ENCHERE: 'Enchères',
  VENTE_INTERETS: 'Enchères',
  HYBRIDE: 'Enchères',
};

export default function TontinesPage() {
  const router = useRouter();
  const [tontines, setTontines] = useState<Tontine[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [membres, setMembres] = useState<Membre[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    nom: '', type: 'CLASSIQUE_NON_VENDABLE' as TontineType,
    montantCotisation: '', frequence: 'MENSUELLE' as FrequenceType,
    dateDebut: new Date().toISOString().split('T')[0],
  });
  const [participants, setParticipants] = useState<Participant[]>([]);

  const typeInfo = TYPE_INFO[formData.type];

  useEffect(() => { loadTontines(); loadMembres(); }, []);

  const loadTontines = async () => {
    try {
      setLoading(true); setError(null);
      const r = await api.get('/tontines');
      const d = r.data;
      setTontines(Array.isArray(d) ? d : (d?.tontines || []));
    } catch (e: any) { setError(e.response?.data?.message || 'Erreur'); setTontines([]); }
    finally { setLoading(false); }
  };

  const loadMembres = async () => {
    try {
      const r = await api.get('/membres');
      const d = r.data;
      const arr = Array.isArray(d) ? d : (d?.membres || []);
      setMembres(arr.filter((m: Membre) => m.statut === 'ACTIF'));
    } catch { setMembres([]); }
  };

  const addParticipant = (membreId: string) => {
    if (!membreId || participants.find(p => p.membreId === membreId)) return;
    setParticipants(prev => [...prev, { membreId, nombreParts: 1, ordre: prev.length + 1 }]);
  };

  const removeParticipant = (membreId: string) => {
    setParticipants(prev => prev.filter(p => p.membreId !== membreId).map((p, i) => ({ ...p, ordre: i + 1 })));
  };

  const moveParticipant = (index: number, dir: 'up' | 'down') => {
    const list = [...participants];
    const swap = dir === 'up' ? index - 1 : index + 1;
    if (swap < 0 || swap >= list.length) return;
    [list[index], list[swap]] = [list[swap], list[index]];
    setParticipants(list.map((p, i) => ({ ...p, ordre: i + 1 })));
  };

  const handleTypeChange = (type: TontineType) => {
    setFormData(p => ({ ...p, type, frequence: type === 'VENDABLE_ENCHERE' ? 'MENSUELLE' : p.frequence }));
    setParticipants([]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (participants.length === 0) { alert('Veuillez ajouter au moins un participant'); return; }
    try {
      setSubmitting(true);
      const payload = {
        nom: formData.nom, type: formData.type,
        montantCotisation: parseFloat(formData.montantCotisation),
        frequence: typeInfo.showFrequence ? formData.frequence : 'MENSUELLE',
        dateDebut: formData.dateDebut, participants,
      };
      const r = await api.post('/tontines', payload);
      setFormData({ nom: '', type: 'CLASSIQUE_NON_VENDABLE', montantCotisation: '', frequence: 'MENSUELLE', dateDebut: new Date().toISOString().split('T')[0] });
      setParticipants([]); setShowCreateModal(false);
      if (r.data?.id) router.push(`/tontines/${r.data.id}`);
      else loadTontines();
    } catch (e: any) { alert(e.response?.data?.message || 'Erreur lors de la création'); }
    finally { setSubmitting(false); }
  };

  if (loading) return <DashboardLayout><div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-green-600"/></div></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3"><Coins className="w-8 h-8"/>Gestion des Tontines</h1>
            <p className="text-gray-500 mt-1">{tontines.length} tontine{tontines.length > 1 ? 's' : ''}</p>
          </div>
          <button onClick={() => setShowCreateModal(true)} className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-green-500 to-orange-500 text-white rounded-lg hover:shadow-lg transition-all">
            <Plus className="w-5 h-5"/>Nouvelle Tontine
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Actives', value: tontines.filter(t => t.statut === 'ACTIVE').length, color: 'text-green-600' },
            { label: 'Total', value: tontines.length, color: 'text-gray-900 dark:text-white' },
            { label: 'Participants', value: tontines.reduce((s, t) => s + (t.parts?.length || 0), 0), color: 'text-blue-600' },
            { label: 'Cycles', value: tontines.reduce((s, t) => s + (t.cycleActuel || 0), 0), color: 'text-orange-600' },
          ].map(stat => (
            <div key={stat.label} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
              <p className="text-sm text-gray-500">{stat.label}</p>
              <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
            </div>
          ))}
        </div>

        {error && <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex justify-between"><p className="text-red-700">{error}</p><button onClick={loadTontines} className="text-sm text-red-600 underline">Réessayer</button></div>}

        {/* Liste */}
        {tontines.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-12 text-center">
            <Coins className="w-16 h-16 text-gray-300 mx-auto mb-4"/>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Aucune tontine</h3>
            <p className="text-gray-500 mb-4">Créez votre première tontine</p>
            <button onClick={() => setShowCreateModal(true)} className="px-4 py-2 bg-gradient-to-r from-green-500 to-orange-500 text-white rounded-lg">Créer une tontine</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tontines.map(t => (
              <div key={t.id} onClick={() => router.push(`/tontines/${t.id}`)}
                className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 hover:shadow-lg transition-all cursor-pointer">
                <div className="flex items-start justify-between mb-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-orange-500 rounded-lg flex items-center justify-center"><Coins className="w-5 h-5 text-white"/></div>
                  <span className={`px-2 py-1 text-xs font-semibold rounded-full ${TYPE_COLORS[t.type] || 'bg-gray-100 text-gray-700'}`}>{TYPE_LABELS[t.type] || t.type}</span>
                </div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-3">{t.nom}</h3>
                <div className="space-y-1.5 text-sm mb-4">
                  <div className="flex justify-between">
                    <span className="text-gray-500">{t.type === 'CLASSIQUE_NON_VENDABLE' ? 'Cotisation/membre' : 'Cagnotte'}</span>
                    <span className="font-semibold">{Number(t.montantCotisation).toLocaleString()} FCFA</span>
                  </div>
                  <div className="flex justify-between"><span className="text-gray-500">Participants</span><span className="font-semibold">{t.parts?.length || 0}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Cycle</span><span className="font-semibold">{t.cycleActuel}</span></div>
                  {t.type === 'CLASSIQUE_NON_VENDABLE' && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Fréquence</span>
                      <span className="font-semibold">{t.frequence === 'JOURNALIERE' ? 'Journalière' : t.frequence === 'HEBDOMADAIRE' ? 'Hebdo' : 'Mensuelle'}</span>
                    </div>
                  )}
                </div>
                <div className="flex gap-2">
                  <button onClick={e => { e.stopPropagation(); router.push(`/tontines/${t.id}/collecter`); }}
                    className="flex-1 py-2 bg-gradient-to-r from-green-500 to-orange-500 text-white rounded-lg text-sm font-medium">Collecter</button>
                  <button onClick={e => { e.stopPropagation(); router.push(`/tontines/${t.id}`); }}
                    className="flex-1 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg text-sm">Détails</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Modal création */}
        {showCreateModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
              <form onSubmit={handleSubmit} className="p-6 space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Nouvelle Tontine</h2>
                  <button type="button" onClick={() => setShowCreateModal(false)}><X className="w-6 h-6 text-gray-400 hover:text-gray-600"/></button>
                </div>

                {/* Type */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Type de tontine *</label>
                  <div className="grid grid-cols-2 gap-3">
                    {(Object.entries(TYPE_INFO) as [TontineType, typeof TYPE_INFO[TontineType]][]).map(([key, info]) => {
                      const Icon = info.icon;
                      const sel = formData.type === key;
                      return (
                        <button key={key} type="button" onClick={() => handleTypeChange(key)}
                          className={`p-4 rounded-xl border-2 text-left transition-all ${sel
                            ? key === 'CLASSIQUE_NON_VENDABLE' ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-purple-500 bg-purple-50 dark:bg-purple-900/20'
                            : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'}`}>
                          <div className="flex items-center gap-2 mb-2">
                            <Icon className={`w-5 h-5 ${key === 'CLASSIQUE_NON_VENDABLE' ? 'text-blue-600' : 'text-purple-600'}`}/>
                            <span className="text-sm font-bold text-gray-900 dark:text-white">{info.label}</span>
                          </div>
                          <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">{info.description}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Champs */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nom *</label>
                    <input type="text" required value={formData.nom}
                      onChange={e => setFormData(p => ({ ...p, nom: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white"
                      placeholder={formData.type === 'VENDABLE_ENCHERE' ? 'Ex: Cagnotte Enchères Mai 2026' : 'Ex: Tontine Mensuelle 2026'}/>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{typeInfo.fieldLabel} *</label>
                    <input type="number" required min="1" value={formData.montantCotisation}
                      onChange={e => setFormData(p => ({ ...p, montantCotisation: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white"
                      placeholder="Ex: 500000"/>
                    <p className="text-xs text-gray-500 mt-1">{typeInfo.fieldHint}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date de début *</label>
                    <input type="date" required value={formData.dateDebut}
                      onChange={e => setFormData(p => ({ ...p, dateDebut: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white"/>
                  </div>
                  {typeInfo.showFrequence && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Fréquence *</label>
                      <select value={formData.frequence} onChange={e => setFormData(p => ({ ...p, frequence: e.target.value as FrequenceType }))}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white">
                        <option value="JOURNALIERE">Journalière</option>
                        <option value="HEBDOMADAIRE">Hebdomadaire</option>
                        <option value="MENSUELLE">Mensuelle</option>
                      </select>
                    </div>
                  )}
                  {!typeInfo.showFrequence && (
                    <div className="bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-lg p-3">
                      <p className="text-sm text-purple-800 dark:text-purple-300">
                        <strong>🔨 Enchères :</strong> La cagnotte est vendue à la demande. Les membres font des offres et le plus offrant remporte le tour. Les intérêts restent dans la caisse de l'association.
                      </p>
                    </div>
                  )}
                </div>

                {/* Participants */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                      {formData.type === 'VENDABLE_ENCHERE' ? 'Membres éligibles aux enchères' : 'Participants'} ({participants.length})
                    </h3>
                    {typeInfo.showOrdre && participants.length > 0 && <p className="text-xs text-gray-500">L'ordre détermine qui reçoit la cagnotte en premier</p>}
                  </div>
                  <select onChange={e => { addParticipant(e.target.value); e.target.value = ''; }}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white mb-3">
                    <option value="">-- Ajouter un membre --</option>
                    {membres.filter(m => !participants.find(p => p.membreId === m.id)).map(m => (
                      <option key={m.id} value={m.id}>{m.numeroMembre} - {m.nom} {m.prenom}</option>
                    ))}
                  </select>
                  {participants.length > 0 ? (
                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                      <table className="w-full text-sm">
                        <thead className="bg-gray-50 dark:bg-gray-900/50">
                          <tr>
                            {typeInfo.showOrdre && <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Ordre</th>}
                            <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Membre</th>
                            {typeInfo.showOrdre && <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Parts</th>}
                            <th className="px-4 py-2 text-right text-xs font-semibold text-gray-500 uppercase">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                          {participants.map((p, index) => {
                            const m = membres.find(mb => mb.id === p.membreId);
                            return (
                              <tr key={p.membreId} className="hover:bg-gray-50 dark:hover:bg-gray-900/30">
                                {typeInfo.showOrdre && (
                                  <td className="px-4 py-2">
                                    <div className="flex items-center gap-1">
                                      <span className="w-6 h-6 bg-green-100 text-green-700 rounded-full flex items-center justify-center text-xs font-bold">{p.ordre}</span>
                                      <div className="flex flex-col gap-0.5">
                                        <button type="button" onClick={() => moveParticipant(index, 'up')} disabled={index === 0} className="text-gray-400 hover:text-gray-600 disabled:opacity-30 text-xs">▲</button>
                                        <button type="button" onClick={() => moveParticipant(index, 'down')} disabled={index === participants.length - 1} className="text-gray-400 hover:text-gray-600 disabled:opacity-30 text-xs">▼</button>
                                      </div>
                                    </div>
                                  </td>
                                )}
                                <td className="px-4 py-2 font-medium text-gray-900 dark:text-white">
                                  {m ? `${m.nom} ${m.prenom}` : 'Inconnu'}<span className="text-xs text-gray-400 ml-1">{m?.numeroMembre}</span>
                                </td>
                                {typeInfo.showOrdre && (
                                  <td className="px-4 py-2">
                                    <input type="number" min="1" value={p.nombreParts}
                                      onChange={e => setParticipants(prev => prev.map(pp => pp.membreId === p.membreId ? { ...pp, nombreParts: parseInt(e.target.value) || 1 } : pp))}
                                      className="w-16 px-2 py-1 border border-gray-300 dark:border-gray-600 rounded focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white text-sm"/>
                                  </td>
                                )}
                                <td className="px-4 py-2 text-right">
                                  <button type="button" onClick={() => removeParticipant(p.membreId)} className="text-red-500 hover:text-red-700 text-xs font-medium">Retirer</button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                      <div className="px-4 py-2 bg-gray-50 dark:bg-gray-900/30 text-xs text-gray-500 border-t border-gray-200 dark:border-gray-700">
                        {formData.type === 'VENDABLE_ENCHERE'
                          ? <><strong>Cagnotte mise aux enchères :</strong> {Number(formData.montantCotisation || 0).toLocaleString()} FCFA · {participants.length} membre(s) éligible(s)</>
                          : <>Cagnotte totale par tour : <strong>{(parseFloat(formData.montantCotisation || '0') * participants.reduce((s, p) => s + p.nombreParts, 0)).toLocaleString()} FCFA</strong></>
                        }
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8 border border-dashed border-gray-300 dark:border-gray-600 rounded-lg text-gray-400">
                      Aucun participant — sélectionnez des membres ci-dessus
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-3 pt-2 border-t border-gray-200 dark:border-gray-700">
                  <button type="button" onClick={() => setShowCreateModal(false)} disabled={submitting} className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50">Annuler</button>
                  <button type="submit" disabled={submitting || participants.length === 0}
                    className="px-6 py-2 bg-gradient-to-r from-green-500 to-orange-500 text-white rounded-lg hover:shadow-lg disabled:opacity-50 flex items-center gap-2">
                    {submitting ? <><Loader2 className="w-4 h-4 animate-spin"/>Création...</> : 'Créer la tontine'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
