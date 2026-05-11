'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import DashboardLayout from '@/components/layout/dashboard-layout';
import { ArrowLeft, Loader2, Gavel, Info, Plus, Trash2, TrendingUp } from 'lucide-react';
import api from '@/lib/api';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Membre {
  id: string;
  nom: string;
  prenom: string;
  numeroMembre: string;
}

interface Participant {
  id: string;
  membreId: string;
  membre: Membre;
  nombreParts: number;
  ordre: number;
  aBeneficie: boolean;
}

interface Tontine {
  id: string;
  nom: string;
  montantCotisation: number;
  parts?: Participant[];
  participants?: Participant[];
}

interface AcheteurPart {
  acheteurId: string;
  montantOffre: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function nomComplet(m?: Membre) {
  if (!m) return '—';
  return `${m.prenom} ${m.nom}`;
}

function formatMontant(n: number) {
  return n.toLocaleString('fr-FR') + ' FCFA';
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function VendreTourPage() {
  const params = useParams();
  const router = useRouter();

  const [tontine, setTontine] = useState<Tontine | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Formulaire
  const [tourVendu, setTourVendu] = useState<number>(1);
  const [modalite, setModalite] = useState<'LOT_UNIQUE' | 'MULTI_PARTS'>('LOT_UNIQUE');
  // LOT_UNIQUE
  const [acheteurId, setAcheteurId] = useState('');
  const [montantOffre, setMontantOffre] = useState('');
  // MULTI_PARTS
  const [acheteurs, setAcheteurs] = useState<AcheteurPart[]>([{ acheteurId: '', montantOffre: '' }]);

  useEffect(() => {
    if (params.id) loadTontine();
  }, [params.id]);

  const loadTontine = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/tontines/${params.id}`);
      const data = res.data;
      if (!data.parts && data.participants) data.parts = data.participants;
      setTontine(data);
      const parts = data.parts || [];
      if (parts.length > 0) setTourVendu(parts[0].ordre);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  };

  const participants = tontine?.parts || [];
  const totalParts = participants.reduce((s, p) => s + p.nombreParts, 0);
  // Pour enchères : montantCotisation EST la cagnotte (pas cotisation × parts)
  const cagnotte = tontine?.montantCotisation || 0;

  // Calcul offre totale et intérêts
  const offreTotale =
    modalite === 'LOT_UNIQUE'
      ? parseFloat(montantOffre) || 0
      : acheteurs.reduce((s, a) => s + (parseFloat(a.montantOffre) || 0), 0);
  const interets = cagnotte - offreTotale;
  const offreValide = offreTotale > 0 && offreTotale < cagnotte;

  // MULTI_PARTS helpers
  const addAcheteur = () => setAcheteurs([...acheteurs, { acheteurId: '', montantOffre: '' }]);
  const removeAcheteur = (i: number) => setAcheteurs(acheteurs.filter((_, idx) => idx !== i));
  const updateAcheteur = (i: number, field: keyof AcheteurPart, value: string) => {
    const updated = [...acheteurs];
    updated[i] = { ...updated[i], [field]: value };
    setAcheteurs(updated);
  };

  const handleSubmit = async () => {
    if (!tontine) return;
    setError(null);

    if (!offreValide) {
      setError("L'offre totale doit être inférieure à la cagnotte et supérieure à 0.");
      return;
    }

    if (modalite === 'LOT_UNIQUE' && !acheteurId) {
      setError('Veuillez sélectionner un acheteur.');
      return;
    }

    if (modalite === 'MULTI_PARTS' && acheteurs.some((a) => !a.acheteurId || !a.montantOffre)) {
      setError('Veuillez remplir tous les champs des acheteurs.');
      return;
    }

    setSubmitting(true);
    try {
      if (modalite === 'LOT_UNIQUE') {
        await api.post(`/tontines/${params.id}/vendre-tour`, {
          acheteurId,
          tourOriginal: tourVendu,
          montantOffre: parseFloat(montantOffre),
        });
      } else {
        // Pour MULTI_PARTS : on envoie une requête par acheteur
        for (const a of acheteurs) {
          await api.post(`/tontines/${params.id}/vendre-tour`, {
            acheteurId: a.acheteurId,
            tourOriginal: tourVendu,
            montantOffre: parseFloat(a.montantOffre),
          });
        }
      }
      setSuccess(true);
      setTimeout(() => router.push(`/tontines/${params.id}`), 1500);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur lors de la vente');
    } finally {
      setSubmitting(false);
    }
  };

  // ── Loading ──
  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto space-y-6 pb-10">

        {/* ── Header ── */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push(`/tontines/${params.id}`)}
            className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            Retour
          </button>
          <div className="h-5 w-px bg-gray-300 dark:bg-gray-600" />
          <h1 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Gavel className="w-5 h-5 text-purple-500" />
            Vendre un Tour aux Enchères
          </h1>
        </div>

        {/* ── Explication ── */}
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4 flex gap-3">
          <Info className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
          <div className="text-sm text-blue-800 dark:text-blue-300 space-y-1">
            <p className="font-semibold">Comment fonctionne la vente d'un tour ?</p>
            <p>
              Un membre cède son droit à recevoir la cagnotte. L'acheteur propose un montant
              inférieur à la cagnotte totale. La différence constitue les intérêts que l'acheteur
              gagnera lorsque son tour arrivera.
            </p>
            <p className="font-medium">
              Cagnotte totale de cette tontine : <span className="text-blue-900 dark:text-blue-200">{formatMontant(cagnotte)}</span>
            </p>
          </div>
        </div>

        {/* ── Formulaire ── */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 space-y-5">

          {/* Succès */}
          {success && (
            <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-3 text-green-700 dark:text-green-400 text-sm font-medium">
              ✓ Tour vendu avec succès ! Redirection en cours…
            </div>
          )}

          {/* Erreur */}
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3 text-red-700 dark:text-red-400 text-sm">
              {error}
            </div>
          )}

          {/* Tour à vendre */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              Tour à vendre
            </label>
            <select
              value={tourVendu}
              onChange={(e) => setTourVendu(parseInt(e.target.value))}
              className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-400 focus:border-transparent"
            >
              {participants.map((p) => (
                <option key={p.ordre} value={p.ordre}>
                  Tour #{p.ordre} — {nomComplet(p.membre)} ({p.membre.numeroMembre})
                  {p.aBeneficie ? ' ✓ déjà bénéficié' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Modalité */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              Modalité de vente
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setModalite('LOT_UNIQUE')}
                className={`px-4 py-3 rounded-lg border-2 text-sm font-medium transition-all ${
                  modalite === 'LOT_UNIQUE'
                    ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300'
                    : 'border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:border-gray-300'
                }`}
              >
                Lot unique
                <p className="text-xs font-normal mt-0.5 opacity-70">1 acheteur, 1 offre</p>
              </button>
              <button
                type="button"
                onClick={() => setModalite('MULTI_PARTS')}
                className={`px-4 py-3 rounded-lg border-2 text-sm font-medium transition-all ${
                  modalite === 'MULTI_PARTS'
                    ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300'
                    : 'border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:border-gray-300'
                }`}
              >
                Multi-parts
                <p className="text-xs font-normal mt-0.5 opacity-70">Plusieurs acheteurs</p>
              </button>
            </div>
          </div>

          {/* LOT_UNIQUE */}
          {modalite === 'LOT_UNIQUE' && (
            <>
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Acheteur
                </label>
                <select
                  value={acheteurId}
                  onChange={(e) => setAcheteurId(e.target.value)}
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-400 focus:border-transparent"
                >
                  <option value="">— Sélectionner un acheteur —</option>
                  {participants.map((p) => (
                    <option key={p.membre.id} value={p.membre.id}>
                      {p.membre.numeroMembre} — {nomComplet(p.membre)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Montant de l'offre (FCFA)
                </label>
                <input
                  type="number"
                  value={montantOffre}
                  onChange={(e) => setMontantOffre(e.target.value)}
                  placeholder={`Max : ${(cagnotte - 1).toLocaleString('fr-FR')}`}
                  className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-400 focus:border-transparent"
                />
              </div>
            </>
          )}

          {/* MULTI_PARTS */}
          {modalite === 'MULTI_PARTS' && (
            <div className="space-y-3">
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                Acheteurs et leurs offres
              </label>
              {acheteurs.map((a, i) => (
                <div key={i} className="flex gap-2 items-start">
                  <div className="flex-1 grid grid-cols-2 gap-2">
                    <select
                      value={a.acheteurId}
                      onChange={(e) => updateAcheteur(i, 'acheteurId', e.target.value)}
                      className="border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-purple-400 focus:border-transparent"
                    >
                      <option value="">— Acheteur —</option>
                      {participants.map((p) => (
                        <option key={p.membre.id} value={p.membre.id}>
                          {p.membre.numeroMembre} — {nomComplet(p.membre)}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      value={a.montantOffre}
                      onChange={(e) => updateAcheteur(i, 'montantOffre', e.target.value)}
                      placeholder="Offre (FCFA)"
                      className="border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-purple-400 focus:border-transparent"
                    />
                  </div>
                  {acheteurs.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeAcheteur(i)}
                      className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={addAcheteur}
                className="flex items-center gap-2 text-sm text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Ajouter un acheteur
              </button>
            </div>
          )}

          {/* Récapitulatif intérêts */}
          <div className={`rounded-lg p-4 border ${offreValide ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800' : 'bg-gray-50 dark:bg-gray-700/50 border-gray-200 dark:border-gray-600'}`}>
            <p className="text-xs font-semibold uppercase text-gray-500 dark:text-gray-400 mb-2">Récapitulatif</p>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Cagnotte totale</span>
                <span className="font-semibold text-gray-900 dark:text-white">{formatMontant(cagnotte)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Offre totale</span>
                <span className="font-semibold text-gray-900 dark:text-white">{formatMontant(offreTotale)}</span>
              </div>
              <div className="border-t border-gray-200 dark:border-gray-600 pt-1 flex justify-between">
                <span className="font-semibold text-gray-700 dark:text-gray-300">Intérêts générés</span>
                <span className={`font-bold text-lg ${interets > 0 ? 'text-green-600 dark:text-green-400' : 'text-red-500'}`}>
                  {interets > 0 ? '+' : ''}{formatMontant(interets)}
                </span>
              </div>
            </div>
            {offreTotale >= cagnotte && offreTotale > 0 && (
              <p className="text-xs text-red-600 dark:text-red-400 mt-2">
                ⚠ L'offre doit être strictement inférieure à la cagnotte pour générer des intérêts.
              </p>
            )}
          </div>

          {/* Bouton soumettre */}
          <button
            onClick={handleSubmit}
            disabled={submitting || !offreValide || success}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-purple-500 to-purple-700 text-white rounded-lg hover:shadow-lg transition-all disabled:opacity-50 font-semibold"
          >
            {submitting ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <TrendingUp className="w-5 h-5" />
                Enregistrer la vente
              </>
            )}
          </button>
        </div>
      </div>
    </DashboardLayout>
  );
}
