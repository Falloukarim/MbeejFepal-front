'use client';

import { useEffect, useState } from 'react';
import Layout from '@/components/layout/Layout';
import { getTechnicians, createTechnician, setTechnicianActive, deleteTechnician, type User } from '@/lib/api';
import toast from 'react-hot-toast';
import { 
  Users, UserPlus, Mail, Phone, Lock, Loader2, 
  Trash2, Power, PowerOff, ShieldCheck, UserCheck
} from 'lucide-react';

export default function TechniciansPage() {
  const [technicians, setTechnicians] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // État du formulaire
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
  });

  // Charger la liste au montage
  const fetchList = async () => {
    try {
      const data = await getTechnicians();
      setTechnicians(data);
    } catch (error) {
      toast.error('Erreur lors du chargement de l\'équipe');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchList();
  }, []);

  // Créer un technicien
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.phone || formData.password.length < 6) {
      toast.error('Veuillez remplir tous les champs (mot de passe min. 6 caractères)');
      return;
    }

    setIsSubmitting(true);
    try {
      await createTechnician(formData);
      toast.success('Technicien ajouté avec succès !');
      setFormData({ name: '', email: '', phone: '', password: '' }); // Reset
      fetchList(); // Rafraîchir la liste
    } catch (error: any) {
      const msg = error.response?.data?.message || 'Erreur lors de la création';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Activer / Désactiver
  const handleToggleActive = async (id: string, currentStatus: boolean) => {
    setActionLoading(id);
    try {
      await setTechnicianActive(id, !currentStatus);
      toast.success(`Technicien ${!currentStatus ? 'activé' : 'désactivé'}`);
      // Mise à jour locale optimiste
      setTechnicians(prev => prev.map(t => t.id === id ? { ...t, is_active: !currentStatus } : t));
    } catch (error) {
      toast.error('Erreur lors du changement de statut');
    } finally {
      setActionLoading(null);
    }
  };

  // Supprimer
  const handleDelete = async (id: string) => {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer définitivement ce technicien ?")) return;
    
    setActionLoading(id);
    try {
      await deleteTechnician(id);
      toast.success('Technicien supprimé');
      setTechnicians(prev => prev.filter(t => t.id !== id));
    } catch (error) {
      toast.error('Erreur lors de la suppression');
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <Layout>
      <div className="mb-8 max-w-6xl">
        <h1 className="text-3xl font-bold text-white flex items-center gap-3">
          <Users className="w-8 h-8 text-amber-500" />
          Mon Équipe Technique
        </h1>
        <p className="text-gray-400 mt-2">
          Ajoutez des techniciens pour qu'ils puissent gérer vos routeurs et vos tickets sans accéder à votre portefeuille.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 max-w-6xl">
        
        {/* ─────────── COLONNE GAUCHE : Formulaire de création ─────────── */}
        <div className="xl:col-span-1">
          <div className="relative overflow-hidden bg-gradient-to-br from-gray-900 to-black rounded-[32px] shadow-2xl p-6 border border-white/10 sticky top-24">
            <div className="absolute top-0 right-0 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>

            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-amber-500/10 rounded-xl flex items-center justify-center border border-amber-500/20">
                  <UserPlus className="w-5 h-5 text-amber-500" />
                </div>
                <h2 className="text-xl font-bold text-white">Nouveau Technicien</h2>
              </div>

              <form onSubmit={handleCreate} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1.5">Nom complet</label>
                  <div className="relative">
                    <UserCheck className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 text-white rounded-xl focus:ring-2 focus:ring-amber-500 outline-none transition text-sm"
                      placeholder="Ex: Moussa Diop"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1.5">Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 text-white rounded-xl focus:ring-2 focus:ring-amber-500 outline-none transition text-sm"
                      placeholder="technicien@email.com"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1.5">Téléphone</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 text-white rounded-xl focus:ring-2 focus:ring-amber-500 outline-none transition text-sm"
                      placeholder="77 000 00 00"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1.5">Mot de passe</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                    <input
                      type="password"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 text-white rounded-xl focus:ring-2 focus:ring-amber-500 outline-none transition text-sm"
                      placeholder="••••••••"
                    />
                  </div>
                  <p className="text-[10px] text-gray-500 mt-1">Le technicien pourra changer ce mot de passe plus tard.</p>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full mt-2 bg-[#d97706] text-white font-bold py-3 rounded-xl hover:bg-[#b45309] transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <><Loader2 className="w-5 h-5 animate-spin" /> Création...</>
                  ) : (
                    <><UserPlus className="w-5 h-5" /> Ajouter le technicien</>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* ─────────── COLONNE DROITE : Liste des techniciens ─────────── */}
        <div className="xl:col-span-2">
          <div className="bg-[#0f172a] rounded-[32px] border border-white/10 shadow-2xl overflow-hidden min-h-[400px]">
            <div className="p-6 border-b border-white/10 flex items-center justify-between bg-gradient-to-r from-white/5 to-transparent">
              <h2 className="text-lg font-bold text-white">Membres de l'équipe</h2>
              <span className="bg-amber-500/10 text-amber-500 border border-amber-500/20 py-1 px-3 rounded-full text-xs font-bold">
                {technicians.length} technicien(s)
              </span>
            </div>

            <div className="p-6">
              {isLoading ? (
                <div className="flex justify-center py-10">
                  <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
                </div>
              ) : technicians.length === 0 ? (
                <div className="text-center py-16">
                  <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4 border border-white/10">
                    <Users className="w-10 h-10 text-gray-600" />
                  </div>
                  <h3 className="text-lg font-bold text-white mb-1">Aucun technicien</h3>
                  <p className="text-gray-400 text-sm max-w-xs mx-auto">
                    Vous n'avez pas encore ajouté de technicien. Utilisez le formulaire pour inviter votre premier collaborateur.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {technicians.map((tech) => (
                    <div 
                      key={tech.id} 
                      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border transition-all ${tech.is_active ? 'bg-white/5 border-white/10' : 'bg-red-500/5 border-red-500/10 opacity-70'}`}
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg ${tech.is_active ? 'bg-gradient-to-br from-amber-500 to-orange-600 text-white' : 'bg-gray-800 text-gray-500'}`}>
                          {tech.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-white font-bold">{tech.name}</p>
                            {!tech.is_active && (
                              <span className="text-[10px] font-extrabold uppercase tracking-wider bg-red-500/20 text-red-400 px-2 py-0.5 rounded">Désactivé</span>
                            )}
                            {tech.is_active && (
                              <span className="text-[10px] font-extrabold uppercase tracking-wider bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded">Actif</span>
                            )}
                          </div>
                          <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3 text-xs text-gray-400 mt-1">
                            <span className="flex items-center gap-1"><Mail className="w-3 h-3" /> {tech.email}</span>
                            <span className="flex items-center gap-1"><Phone className="w-3 h-3" /> {tech.phone}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 sm:shrink-0">
                        <button
                          onClick={() => handleToggleActive(tech.id, tech.is_active)}
                          disabled={actionLoading === tech.id}
                          className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all ${
                            tech.is_active 
                              ? 'bg-white/10 text-white hover:bg-white/20' 
                              : 'bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30'
                          }`}
                        >
                          {actionLoading === tech.id ? <Loader2 className="w-4 h-4 animate-spin" /> : 
                           tech.is_active ? <><PowerOff className="w-4 h-4" /> Désactiver</> : <><Power className="w-4 h-4" /> Activer</>}
                        </button>
                        
                        <button
                          onClick={() => handleDelete(tech.id)}
                          disabled={actionLoading === tech.id}
                          className="flex-none p-2 bg-red-500/10 text-red-400 rounded-lg hover:bg-red-500/20 transition-all disabled:opacity-50"
                          title="Supprimer définitivement"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}