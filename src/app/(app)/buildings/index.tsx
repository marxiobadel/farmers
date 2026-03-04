import Button from "@/components/core/button";
import Input from "@/components/core/input";
import axiosInstance from "@/config/axios-config";
import { FARMING_TYPES } from "@/constants/utils";
import { useSession } from "@/context/auth-context";
import { useTheme } from "@/context/theme-context";
import { Building } from "@/types";
import { Feather } from '@expo/vector-icons';
import { RelativePathString, router, Stack } from "expo-router";
import { MotiView } from "moti";
import React, { useMemo, useState } from "react";
import { Alert, FlatList, KeyboardAvoidingView, Modal, Platform, ScrollView, Switch, Text, TextInput, TouchableOpacity, TouchableWithoutFeedback, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

export default function Index() {
    const { user, updateUser } = useSession();
    const { currentTheme } = useTheme();
    const isDark = currentTheme === 'dark';

    const insets = useSafeAreaInsets();

    // --- ÉTATS ---
    const [buildings, setBuildings] = useState<Building[]>(user?.site?.buildings || []);
    const [searchQuery, setSearchQuery] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    // États de la Modal (Formulaire)
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingBuilding, setEditingBuilding] = useState<Building | null>(null);
    const [formData, setFormData] = useState({ name: '', type: '', capacity: '', is_active: true });

    const [showTypeDropdown, setShowTypeDropdown] = useState(false);

    // --- LOGIQUE DE RECHERCHE ET DE TRI ---
    const filteredBuildings = useMemo(() => {
        // 1. On crée une copie du tableau et on le trie par ID décroissant (du plus grand au plus petit)
        const sortedBuildings = [...buildings].sort((a, b) => b.id - a.id);

        // 2. S'il n'y a pas de recherche, on retourne juste la liste triée
        if (!searchQuery) return sortedBuildings;

        // 3. Sinon, on filtre la liste triée
        return sortedBuildings.filter(b => 
            b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            b.type.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }, [buildings, searchQuery]);

    // --- ACTIONS ---
    const openAddModal = () => {
        setEditingBuilding(null);
        setFormData({ name: '', type: '', capacity: '', is_active: true });
        setIsModalVisible(true);
    };

    const openEditModal = (building: Building) => {
        setEditingBuilding(building);
        setFormData({
            name: building.name,
            type: building.type,
            capacity: building.capacity.toString(),
            is_active: building.is_active // On récupère le statut
        });
        setIsModalVisible(true);
    };

    const handleSave = async () => {
        if (!formData.name || !formData.type || !formData.capacity) {
            Alert.alert("Erreur", "Veuillez remplir tous les champs.");
            return;
        }

        setIsLoading(true);
        try {
            const payload = {
                site_id: user?.site?.id,
                name: formData.name,
                type: formData.type,
                capacity: parseInt(formData.capacity, 10),
                is_active: formData.is_active
            };

            let updatedBuildings = [...buildings];
            let savedBuilding: Building | null = null;

            if (editingBuilding) {
                // Modification
                const response = await axiosInstance.put(`buildings/${editingBuilding.id}`, payload);
                savedBuilding = response.data?.data || response.data;

                if (savedBuilding && savedBuilding.id) {
                    // On force le type avec "as Building" pour rassurer TypeScript
                    updatedBuildings = updatedBuildings.map(b => b.id === editingBuilding.id ? (savedBuilding as Building) : b);
                }
            } else {
                // Ajout
                const response = await axiosInstance.post('buildings', payload);
                savedBuilding = response.data?.data || response.data;

                if (savedBuilding && savedBuilding.id) {
                    // Pareil ici
                    updatedBuildings.push(savedBuilding as Building);
                }
            }
         
            // Vérification de sécurité
            if (!savedBuilding || savedBuilding?.capacity === undefined) {
                console.error("Réponse API invalide :", savedBuilding);
                Alert.alert("Erreur serveur", "Le bâtiment a été créé mais le serveur a renvoyé un format inattendu. Veuillez rafraîchir la page.");
                setIsModalVisible(false);
                return;
            }

            // Mise à jour de l'état
            setBuildings(updatedBuildings);

            if (user && user.site) {
                await updateUser({ ...user, site: { ...user.site, buildings: updatedBuildings } });
            }

            setIsModalVisible(false);
        } catch (error: any) {
            console.error("Erreur API :", error?.response?.data || error.message);
            Alert.alert("Erreur", "Impossible d'enregistrer le bâtiment.");
        } finally {
            setIsLoading(false);
        }
    };

    const confirmDelete = (building: Building) => {
        Alert.alert(
            "Supprimer le bâtiment",
            `Êtes-vous sûr de vouloir supprimer "${building.name}" ? Cette action est irréversible et supprimera toutes les bandes associées.`,
            [
                { text: "Annuler", style: "cancel" },
                { text: "Oui, supprimer", style: "destructive", onPress: () => handleDelete(building) }
            ]
        );
    };

    const handleDelete = async (building: Building) => {
        try {
            // Optionnel: afficher un loader global ou local
            await axiosInstance.delete(`buildings/${building.id}`);

            const updatedBuildings = buildings.filter(b => b.id !== building.id);
            setBuildings(updatedBuildings);

            // Mettre à jour le contexte global
            if (user && user.site) {
                await updateUser({ ...user, site: { ...user.site, buildings: updatedBuildings } });
            }
        } catch (error) {
            Alert.alert("Erreur", "Impossible de supprimer ce bâtiment.");
        }
    };

    // --- RENDU D'UN BÂTIMENT ---
    const renderBuildingCard = ({ item, index }: { item: Building, index: number }) => {
        const occupancyRatio = item.capacity > 0 ? (item.current_quantity / item.capacity) * 100 : 0;

        return (
            <MotiView
                from={{ opacity: 0, translateY: 20 }}
                animate={{ opacity: 1, translateY: 0 }}
                transition={{ delay: index * 50, type: 'timing', duration: 300 }}
            >
                {/* Le clic principal navigue vers les détails du bâtiment */}
                <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => router.push(`/buildings/${item.id}` as RelativePathString)}
                    className={`p-4 rounded-2xl mb-4 border shadow-sm ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}
                >
                    <View className="flex-row items-start justify-between mb-3">
                        <View className="flex-1">
                            <View className="flex-row items-center mb-1">
                                <Text className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-900'}`} numberOfLines={1}>
                                    {item.name}
                                </Text>
                                <View className={`ml-3 px-2 py-0.5 rounded-md ${item.is_active ? 'bg-blue-100 dark:bg-blue-900/40' : 'bg-gray-100'}`}>
                                    <Text className={`text-[10px] font-bold uppercase tracking-wider ${item.is_active ? 'text-blue-700 dark:text-blue-400' : 'text-gray-500'}`}>
                                        {item.type}
                                    </Text>
                                </View>
                            </View>

                            <Text className={`text-xs mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                Occupation : <Text className={`font-semibold ${isDark ? 'text-gray-200' : 'text-gray-700'}`}>{item.current_quantity} / {item.capacity}</Text>
                            </Text>
                        </View>

                        {/* Actions Rapides (Modifier / Supprimer) */}
                        <View className="flex-row items-center ml-2 space-x-2">
                            {/* Le bouton de modification n'ouvre que la Modale, sans naviguer */}
                            <TouchableOpacity
                                onPress={() => openEditModal(item)}
                                className={`w-8 h-8 rounded-full items-center justify-center mr-2 ${isDark ? 'bg-gray-700' : 'bg-gray-100'}`}
                            >
                                <Feather name="edit-2" size={14} color={isDark ? '#D1D5DB' : '#4B5563'} />
                            </TouchableOpacity>

                            {/* Le bouton de suppression lance l'alerte */}
                            <TouchableOpacity
                                onPress={() => confirmDelete(item)}
                                className={`w-8 h-8 rounded-full items-center justify-center ${isDark ? 'bg-red-900/30' : 'bg-red-50'}`}
                            >
                                <Feather name="trash-2" size={14} color="#EF4444" />
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* Barre de progression de capacité */}
                    <View className="w-full h-1.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden mt-1">
                        <View
                            className={`h-full rounded-full ${occupancyRatio > 90 ? 'bg-red-500' : occupancyRatio > 70 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                            style={{ width: `${Math.min(occupancyRatio, 100)}%` }}
                        />
                    </View>
                </TouchableOpacity>
            </MotiView>
        );
    };

    return (
        <SafeAreaView edges={["top"]} className={`flex-1 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
            <Stack.Screen options={{ headerShown: false }} />

            {/* HEADER */}
            <View className="px-6 pt-6 pb-4">
                <View className="flex-row justify-between items-center">
                    {/* Gauche : Bouton retour + Titre */}
                    <View className="flex-row items-center">
                        <TouchableOpacity
                            onPress={() => router.back()}
                            className={`mr-4 w-10 h-10 rounded-full items-center justify-center border shadow-sm ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}
                        >
                            <Feather name="arrow-left" size={20} color={isDark ? '#F9FAFB' : '#111827'} />
                        </TouchableOpacity>
                        <View>
                            <Text className={`text-3xl font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                Bâtiments
                            </Text>
                        </View>
                    </View>

                    {/* Droite : Bouton Filtre / Options */}
                    <TouchableOpacity className="w-10 h-10 bg-emerald-100 dark:bg-emerald-900/40 rounded-full items-center justify-center">
                        <Feather name="sliders" size={18} color={isDark ? '#34D399' : '#059669'} />
                    </TouchableOpacity>
                </View>

                {/* Sous-titre dynamique aligné avec le texte (pas avec le bouton retour) */}
                <Text className={`text-sm mt-2 ml-[56px] font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Gérez vos {buildings.length} infrastructures d'élevages
                </Text>
            </View>

            {/* BARRE DE RECHERCHE */}
            <View className="px-6 py-4">
                <View className={`flex-row items-center h-12 px-4 rounded-xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                    <Feather name="search" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
                    <TextInput
                        className={`flex-1 ml-3 text-base ${isDark ? 'text-white' : 'text-gray-900'}`}
                        placeholder="Rechercher un bâtiment..."
                        placeholderTextColor={isDark ? '#9CA3AF' : '#9CA3AF'}
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                    />
                    {searchQuery.length > 0 && (
                        <TouchableOpacity onPress={() => setSearchQuery("")}>
                            <Feather name="x-circle" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            {/* LISTE */}
            <FlatList
                data={filteredBuildings}
                keyExtractor={(item) => item.id.toString()}
                renderItem={renderBuildingCard}
                contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 100 }}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={() => (
                    <View className="items-center justify-center py-20">
                        <Feather name="home" size={48} color={isDark ? '#4B5563' : '#D1D5DB'} />
                        <Text className={`mt-4 text-lg font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            Aucun bâtiment trouvé.
                        </Text>
                    </View>
                )}
            />

            {/* FAB (Floating Action Button) */}
            <MotiView
                from={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', damping: 15, delay: 300 }}
                className="absolute right-6 z-50"
                // On ajoute l'espacement de la Safe Area + 16px de marge
                style={{ bottom: Math.max(insets.bottom + 16, 24) }}
            >
                <TouchableOpacity
                    onPress={openAddModal}
                    className="w-14 h-14 bg-emerald-600 rounded-full items-center justify-center shadow-lg"
                    style={{ shadowColor: '#059669', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 4, elevation: 5 }}
                >
                    <Feather name="plus" size={28} color="#FFFFFF" />
                </TouchableOpacity>
            </MotiView>

            {/* MODAL AJOUT / MODIFICATION (Version Pro Rapide & Épurée) */}
            <Modal
                visible={isModalVisible}
                animationType="fade"
                transparent={true}
                onRequestClose={() => setIsModalVisible(false)}
                statusBarTranslucent={true}
            >
                <TouchableWithoutFeedback onPress={() => setIsModalVisible(false)}>
                    <View className="absolute inset-0" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }} />
                </TouchableWithoutFeedback>

                <KeyboardAvoidingView
                    behavior={Platform.OS === "ios" ? "padding" : "height"}
                    className="flex-1 justify-end"
                    pointerEvents="box-none"
                >
                    {/* Apparition rapide et fluide du panneau principal */}
                    <MotiView
                        from={{ translateY: 500 }}
                        animate={{ translateY: 0 }}
                        // Une physique plus tendue : stiffness élevé et mass faible pour une ouverture très réactive
                        transition={{ type: 'spring', damping: 26, stiffness: 300, mass: 0.5 }}
                        className={`w-full rounded-t-3xl shadow-2xl border-t ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}
                        style={{ paddingBottom: Math.max(insets.bottom, 24) }}
                    >
                        <View className="items-center pt-3 pb-2">
                            <View className={`w-12 h-1.5 rounded-full ${isDark ? 'bg-gray-700' : 'bg-gray-300'}`} />
                        </View>

                        <View className="px-6 pt-2 pb-4">

                            {/* En-tête statique */}
                            <View className="flex-row justify-between items-center mb-6">
                                <Text className={`text-2xl font-extrabold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                    {editingBuilding ? 'Modifier Bâtiment' : 'Nouveau Bâtiment'}
                                </Text>
                                <TouchableOpacity
                                    onPress={() => setIsModalVisible(false)}
                                    className={`p-2 rounded-full ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}
                                >
                                    <Feather name="x" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
                                </TouchableOpacity>
                            </View>

                            {/* Ajout de keyboardShouldPersistTaps pour pouvoir cliquer sur 
                              les éléments de la liste sans que le clavier interfère 
                            */}
                            <ScrollView
                                showsVerticalScrollIndicator={false}
                                className="max-h-[65vh]"
                                contentContainerStyle={{ paddingBottom: 24 }}
                                keyboardShouldPersistTaps="handled"
                            >

                                {/* CHAMP 1 : Nom (zIndex faible) */}
                                <View style={{ zIndex: 1 }}>
                                    <Text className={`text-sm font-bold mb-2 ml-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Nom du bâtiment</Text>
                                    <Input
                                        placeholder="Ex: Poussinière A"
                                        value={formData.name}
                                        onChangeText={(text) => setFormData(prev => ({ ...prev, name: text }))}
                                    />
                                </View>

                                {/* CHAMP 2 : TYPE (Sélecteur Custom) -> Z-INDEX MAXIMAL */}
                                <View style={{ zIndex: 100 }} className="mb-4 relative">
                                    <Text className={`text-sm font-bold mb-2 ml-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Type d'élevage</Text>

                                    <TouchableOpacity
                                        activeOpacity={0.7}
                                        onPress={() => setShowTypeDropdown(!showTypeDropdown)}
                                        className={`w-full h-14 border rounded-xl px-4 flex-row items-center justify-between
                                            ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200'}
                                            ${showTypeDropdown ? 'border-emerald-600' : ''}
                                        `}
                                    >
                                        <Text className={`text-base ${formData.type ? (isDark ? 'text-white' : 'text-gray-900') : (isDark ? 'text-gray-400' : 'text-gray-400')}`}>
                                            {formData.type
                                                ? FARMING_TYPES.find(t => t.value === formData.type)?.label
                                                : "Sélectionner un type..."}
                                        </Text>
                                        <Feather
                                            name={showTypeDropdown ? "chevron-up" : "chevron-down"}
                                            size={20}
                                            color={isDark ? '#9CA3AF' : '#6B7280'}
                                        />
                                    </TouchableOpacity>

                                    {/* La liste déroulante absolue */}
                                    {showTypeDropdown && (
                                        <MotiView
                                            from={{ opacity: 0, translateY: -10 }}
                                            animate={{ opacity: 1, translateY: 0 }}
                                            transition={{ type: 'timing', duration: 150 }}
                                            className={`absolute top-[84px] left-0 right-0 rounded-xl border overflow-hidden shadow-xl
                                                ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}
                                            `}
                                            style={{ elevation: 10, zIndex: 999 }}
                                        >
                                            {FARMING_TYPES.map((type, index) => (
                                                <TouchableOpacity
                                                    key={type.value}
                                                    onPress={() => {
                                                        setFormData(prev => ({ ...prev, type: type.value }));
                                                        setShowTypeDropdown(false);
                                                    }}
                                                    className={`px-4 py-4 flex-row items-center justify-between
                                                        ${index !== FARMING_TYPES.length - 1 ? (isDark ? 'border-b border-gray-700' : 'border-b border-gray-50') : ''}
                                                        ${formData.type === type.value ? (isDark ? 'bg-emerald-900/20' : 'bg-emerald-50/50') : ''}
                                                    `}
                                                >
                                                    <Text className={`text-base ${formData.type === type.value ? 'text-emerald-600 font-bold dark:text-emerald-400' : (isDark ? 'text-gray-200' : 'text-gray-700')}`}>
                                                        {type.label}
                                                    </Text>
                                                    {formData.type === type.value && (
                                                        <Feather name="check" size={18} color={isDark ? '#34D399' : '#059669'} />
                                                    )}
                                                </TouchableOpacity>
                                            ))}
                                        </MotiView>
                                    )}
                                </View>

                                {/* CHAMP 3 : Capacité (zIndex faible) */}
                                <View style={{ zIndex: 1 }}>
                                    <Text className={`text-sm font-bold mb-2 ml-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Capacité maximale</Text>
                                    <Input
                                        placeholder="Ex: 5000"
                                        keyboardType="numeric"
                                        value={formData.capacity}
                                        onChangeText={(text) => setFormData(prev => ({ ...prev, capacity: text }))}
                                    />
                                </View>

                                {/* CHAMP 4 : Statut (Switch iOS/Android style) */}
                                <View style={{ zIndex: 1 }} className={`mt-2 mb-2 p-4 rounded-xl border flex-row items-center justify-between ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200'}`}>
                                    <View className="flex-1 mr-4">
                                        <Text className={`text-base font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                            Bâtiment actif
                                        </Text>
                                        <Text className={`text-xs mt-0.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                            {formData.is_active
                                                ? 'Opérationnel (Peut recevoir des bandes)'
                                                : 'Inactif (Fermeture, nettoyage, ou maintenance)'}
                                        </Text>
                                    </View>
                                    <Switch
                                        value={formData.is_active}
                                        onValueChange={(val) => setFormData(prev => ({ ...prev, is_active: val }))}
                                        trackColor={{ false: isDark ? '#4B5563' : '#D1D5DB', true: '#34D399' }}
                                        thumbColor={Platform.OS === 'ios' ? '#FFFFFF' : (formData.is_active ? '#059669' : '#F9FAFB')}
                                        ios_backgroundColor={isDark ? '#4B5563' : '#D1D5DB'}
                                    />
                                </View>

                                {/* BOUTON DE SOUMISSION DANS LE SCROLLVIEW (zIndex faible) */}
                                <View style={{ zIndex: 1, marginTop: 8 }}>
                                    <Button
                                        title={editingBuilding ? "Enregistrer" : "Créer le bâtiment"}
                                        onPress={handleSave}
                                        loading={isLoading}
                                    />
                                </View>

                            </ScrollView>
                        </View>
                    </MotiView>
                </KeyboardAvoidingView>
            </Modal>
        </SafeAreaView>
    );
}