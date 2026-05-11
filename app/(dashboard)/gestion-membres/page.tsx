'use client';

import DashboardLayout from '@/components/layout/dashboard-layout';
import { Users, Plus, Search, Edit, Check, X, Loader2, UserCheck, Key } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { useAuthStore } from '@/store/auth';

interface Membre {
  id: string;
  numeroMembre: string;
  nom: string;
  prenom: string;
  telephone: string;
  email?: string;
  statut: string;
  dateAdhesion: string;
  user?: { email: string; role: string } | null;
}

export default function GestionMembresPage() {
  const router = useRouter();
  const { user: currentUser } = useAuthStore();
  const [membres, setMembres] = useState<Membre[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const [formData, setFormData] = useState({
    nom: '',
    prenom: '',
    telephone: '',
    email: '',
    dateNaissance: '',
    adresse: '',
    situationMatrimoniale: 'CELIBATAIRE',
    nombreEnfants: '',
    // Accès application
    donnerAcces: false,
    accessEmail: '',
    accessPassword: '',
    accessRole: 'MEMBRE',
  });

  useEffect(() => {
    loadMembres();
  }, []);

  const loadMembres = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get('/membres');
      const data = response.data;
      const membresArray = Array.isArray(data) ? data : (Array.isArray(data?.membres) ? data.membres : []);
      setMembres(membresArray);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur lors du chargement des membres');
      setMembres([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);

      let userId: string | undefined;

      // 1. Si on donne un accès, créer d'abord le compte utilisateur
      if (formData.donnerAcces && formData.accessEmail && formData.accessPassword) {
        const tenantId = currentUser?.tenantId;
        const registerRes = await api.post('/auth/register', {
          email: formData.accessEmail,
          password: formData.accessPassword,
          role: formData.accessRole,
          tenantId,
        });
        userId = registerRes.data.id;
      }

      // 2. Créer le membre
      const dataToSend: any = {
        nom: formData.nom,
        prenom: formData.prenom,
        telephone: formData.telephone,
        email: formData.email || formData.accessEmail || undefined,
        dateNaissance: formData.dateNaissance || undefined,
        adresse: formData.adresse || undefined,
        situationMatrimoniale: formData.situationMatrimoniale,
        nombreEnfants: formData.nombreEnfants ? parseInt(formData.nombreEnfants) : undefined,
        userId,
      };

      await api.post('/membres', dataToSend);

      setFormData({
        nom: '', prenom: '', telephone: '', email: '',
        dateNaissance: '', adresse: '', situationMatrimoniale: 'CELIBATAIRE',
        nombreEnfants: '', donnerAcces: false, accessEmail: '',
        accessPassword: '', accessRole: 'MEMBRE',
      });
      setShowCreateModal(false);
      await loadMembres();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Erreur lors de la création du membre');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (membreId: string, newStatus: string) => {
    try {
      await api.patch(`/membres/${membreId}/status`, { statut: newStatus });
      await loadMembres();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Erreur lors de la modification du statut');
    }
  };

  const filteredMembres = membres.filter(m =>
    m.nom.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.prenom.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.numeroMembre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (m.email && m.email.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const canCreate = currentUser?.role === 'PRESIDENT' || currentUser?.role === 'SECRETAIRE';

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-green-600" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
              <Users className="w-8 h-8" />
              Gestion des Membres
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              {membres.length} membre{membres.length > 1 ? 's' : ''} au total
            </p>
          </div>
          {canCreate && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-green-500 to-orange-500 text-white rounded-lg hover:shadow-lg transition-all"
            >
              <Plus className="w-5 h-5" />
              Nouveau Membre
            </button>
          )}
        </div>

        {/* Stats + Recherche */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
            <p className="text-sm text-gray-500">Total</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{membres.length}</p>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
            <p className="text-sm text-gray-500">Actifs</p>
            <p className="text-2xl font-bold text-green-600">{membres.filter(m => m.statut === 'ACTIF').length}</p>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
            <p className="text-sm text-gray-500">Avec accès app</p>
            <p className="text-2xl font-bold text-blue-600">{membres.filter(m => m.user).length}</p>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Rechercher..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white"
              />
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center justify-between">
            <p className="text-red-700">{error}</p>
            <button onClick={loadMembres} className="text-sm text-red-600 underline">Réessayer</button>
          </div>
        )}

        {/* Table */}
        {filteredMembres.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-12 text-center">
            <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Aucun membre</h3>
            <p className="text-gray-500 mb-4">
              {searchTerm ? 'Aucun résultat pour cette recherche' : 'Commencez par créer un membre'}
            </p>
            {canCreate && (
              <button
                onClick={() => setShowCreateModal(true)}
                className="px-4 py-2 bg-gradient-to-r from-green-500 to-orange-500 text-white rounded-lg"
              >
                Créer un membre
              </button>
            )}
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-900/50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">N°</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Membre</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Contact</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Accès App</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Statut</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Adhésion</th>
                    {canCreate && (
                      <th className="px-6 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {filteredMembres.map((membre) => (
                    <tr key={membre.id} className="hover:bg-gray-50 dark:hover:bg-gray-900/30 transition-colors">
                      <td className="px-6 py-4 text-sm font-mono text-gray-600 dark:text-gray-400">
                        {membre.numeroMembre}
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-semibold text-gray-900 dark:text-white">{membre.nom} {membre.prenom}</p>
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <p className="text-gray-900 dark:text-white">{membre.telephone}</p>
                        {membre.email && <p className="text-gray-500">{membre.email}</p>}
                      </td>
                      <td className="px-6 py-4">
                        {membre.user ? (
                          <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full">
                            <UserCheck className="w-3 h-3" />
                            {membre.user.role}
                          </span>
                        ) : (
                          <span className="text-xs text-gray-400">Aucun accès</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-full ${
                          membre.statut === 'ACTIF'
                            ? 'bg-green-100 text-green-800'
                            : membre.statut === 'OBSERVATION'
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-gray-100 text-gray-600'
                        }`}>
                          {membre.statut}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {new Date(membre.dateAdhesion).toLocaleDateString('fr-FR')}
                      </td>
                      {canCreate && (
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {membre.statut !== 'ACTIF' && (
                              <button
                                onClick={() => handleStatusChange(membre.id, 'ACTIF')}
                                className="p-1.5 text-green-600 hover:bg-green-50 rounded"
                                title="Activer"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                            )}
                            {membre.statut === 'ACTIF' && (
                              <button
                                onClick={() => handleStatusChange(membre.id, 'OBSERVATION')}
                                className="p-1.5 text-yellow-600 hover:bg-yellow-50 rounded"
                                title="Mettre en observation"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              onClick={() => router.push(`/membres/${membre.id}`)}
                              className="p-1.5 text-blue-600 hover:bg-blue-50 rounded"
                              title="Voir le profil"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Modal création */}
        {showCreateModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <form onSubmit={handleSubmit} className="p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Nouveau Membre</h2>
                  <button type="button" onClick={() => setShowCreateModal(false)}>
                    <X className="w-6 h-6 text-gray-400 hover:text-gray-600" />
                  </button>
                </div>

                {/* Infos personnelles */}
                <div>
                  <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">Informations personnelles</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nom *</label>
                      <input type="text" required value={formData.nom}
                        onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white"
                        placeholder="Nom de famille" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Prénom *</label>
                      <input type="text" required value={formData.prenom}
                        onChange={(e) => setFormData({ ...formData, prenom: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white"
                        placeholder="Prénom" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Téléphone *</label>
                      <input type="tel" required value={formData.telephone}
                        onChange={(e) => setFormData({ ...formData, telephone: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white"
                        placeholder="0600000000" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email</label>
                      <input type="email" value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white"
                        placeholder="email@exemple.com" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date de naissance</label>
                      <input type="date" value={formData.dateNaissance}
                        onChange={(e) => setFormData({ ...formData, dateNaissance: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Situation matrimoniale</label>
                      <select value={formData.situationMatrimoniale}
                        onChange={(e) => setFormData({ ...formData, situationMatrimoniale: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white">
                        <option value="CELIBATAIRE">Célibataire</option>
                        <option value="MARIE">Marié(e)</option>
                        <option value="DIVORCE">Divorcé(e)</option>
                        <option value="VEUF">Veuf(ve)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nombre d'enfants</label>
                      <input type="number" min="0" value={formData.nombreEnfants}
                        onChange={(e) => setFormData({ ...formData, nombreEnfants: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white"
                        placeholder="0" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Adresse</label>
                      <input type="text" value={formData.adresse}
                        onChange={(e) => setFormData({ ...formData, adresse: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white"
                        placeholder="Adresse" />
                    </div>
                  </div>
                </div>

                {/* Accès application */}
                <div className="border border-gray-200 dark:border-gray-700 rounded-xl p-4">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input type="checkbox" checked={formData.donnerAcces}
                      onChange={(e) => setFormData({ ...formData, donnerAcces: e.target.checked })}
                      className="w-4 h-4 text-green-600 rounded" />
                    <div className="flex items-center gap-2">
                      <Key className="w-4 h-4 text-green-600" />
                      <span className="font-medium text-gray-900 dark:text-white">Donner accès à l'application</span>
                    </div>
                  </label>

                  {formData.donnerAcces && (
                    <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email de connexion *</label>
                        <input type="email" required={formData.donnerAcces} value={formData.accessEmail}
                          onChange={(e) => setFormData({ ...formData, accessEmail: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white"
                          placeholder="email@connexion.com" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Mot de passe *</label>
                        <input type="password" required={formData.donnerAcces} value={formData.accessPassword}
                          onChange={(e) => setFormData({ ...formData, accessPassword: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white"
                          placeholder="Minimum 6 caractères" minLength={6} />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Rôle</label>
                        <select value={formData.accessRole}
                          onChange={(e) => setFormData({ ...formData, accessRole: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white">
                          <option value="MEMBRE">Membre</option>
                          <option value="SECRETAIRE">Secrétaire</option>
                          <option value="TRESORIER">Trésorier</option>
                          <option value="COMMISSAIRE">Commissaire</option>
                          {currentUser?.role === 'PRESIDENT' && <option value="PRESIDENT">Président</option>}
                        </select>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button type="button" onClick={() => setShowCreateModal(false)} disabled={submitting}
                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50">
                    Annuler
                  </button>
                  <button type="submit" disabled={submitting}
                    className="px-6 py-2 bg-gradient-to-r from-green-500 to-orange-500 text-white rounded-lg hover:shadow-lg disabled:opacity-50 flex items-center gap-2">
                    {submitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Création...</> : 'Créer le membre'}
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