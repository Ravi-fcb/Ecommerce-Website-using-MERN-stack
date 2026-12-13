import { useEffect, useState } from 'react';
import { User, MapPin, Plus, Trash2, Edit2, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { safeArray, getErrorMessage } from '../../utils/formatters';

const emptyAddr = {
  label: 'Home',
  fullName: '',
  phone: '',
  street: '',
  apartment: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
  isDefault: false,
};

const ProfilePage = () => {
  const { user, updateProfile } = useAuth();

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [addresses, setAddresses] = useState([]);
  const [showAddrModal, setShowAddrModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [addrForm, setAddrForm] = useState(emptyAddr);

  const fetchAddresses = async () => {
    try {
      const { data } = await api.get('/addresses');
      setAddresses(safeArray(data?.addresses));
    } catch {
      setAddresses([]);
    }
  };

  useEffect(() => {
    setProfileForm({ name: user?.name || '', phone: user?.phone || '' });
    fetchAddresses();
  }, [user]);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateProfile(profileForm);
    } finally {
      setSavingProfile(false);
    }
  };

  const openAddAddress = () => {
    setEditingId(null);
    setAddrForm({ ...emptyAddr, fullName: user?.name || '', phone: user?.phone || '' });
    setShowAddrModal(true);
  };

  const openEditAddress = (addr) => {
    setEditingId(addr._id);
    setAddrForm({
      label: addr.label || 'Home',
      fullName: addr.fullName,
      phone: addr.phone,
      street: addr.street,
      apartment: addr.apartment || '',
      city: addr.city,
      state: addr.state,
      postalCode: addr.postalCode,
      country: addr.country || 'India',
      isDefault: addr.isDefault,
    });
    setShowAddrModal(true);
  };

  const handleAddrSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/addresses/${editingId}`, addrForm);
        toast.success('Address updated.');
      } else {
        await api.post('/addresses', addrForm);
        toast.success('Address added.');
      }
      setShowAddrModal(false);
      fetchAddresses();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleSetDefault = async (id) => {
    try {
      await api.put(`/addresses/${id}`, { isDefault: true });
      toast.success('Default address updated.');
      fetchAddresses();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDeleteAddress = async (id) => {
    if (!window.confirm('Delete this address?')) return;
    try {
      await api.delete(`/addresses/${id}`);
      toast.success('Address deleted.');
      fetchAddresses();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
        Account & Address Book
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Profile Form */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
          <div className="flex items-center gap-2.5 mb-5">
            <User className="w-5 h-5 text-[#4F46E5]" />
            <h2 className="text-lg font-bold text-[#0F172A]">My Profile</h2>
          </div>

          <form onSubmit={handleProfileSave} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
                Full Name
              </label>
              <input
                required
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#4F46E5]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
                Email Address
              </label>
              <input
                disabled
                value={user?.email || ''}
                className="w-full border border-slate-200 bg-slate-50 text-slate-500 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
                Phone Number
              </label>
              <input
                value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                placeholder="+91 98765 43210"
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#4F46E5]"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="w-full bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-semibold py-2.5 rounded-xl transition"
            >
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>

        {/* Address Book */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <MapPin className="w-5 h-5 text-[#4F46E5]" />
              <h2 className="text-lg font-bold text-[#0F172A]">Saved Addresses</h2>
            </div>
            <button
              type="button"
              onClick={openAddAddress}
              className="inline-flex items-center gap-1.5 bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold px-3.5 py-2 rounded-xl"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Address
            </button>
          </div>

          {addresses.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">
              No saved addresses yet. Add one for faster checkout.
            </p>
          ) : (
            <div className="space-y-3">
              {addresses.map((addr) => (
                <div
                  key={addr._id}
                  className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase text-[#4F46E5]">
                        {addr.label}
                      </span>
                      {addr.isDefault && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full">
                          <Check className="w-3 h-3" />
                          Default
                        </span>
                      )}
                    </div>
                    <p className="font-bold text-sm text-[#0F172A] mt-1">{addr.fullName}</p>
                    <p className="text-xs text-slate-600">
                      {addr.street}
                      {addr.apartment ? `, ${addr.apartment}` : ''}, {addr.city}, {addr.state} -{' '}
                      {addr.postalCode}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">Phone: {addr.phone}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {!addr.isDefault && (
                      <button
                        type="button"
                        onClick={() => handleSetDefault(addr._id)}
                        className="text-xs font-semibold text-[#4F46E5] hover:underline px-2"
                      >
                        Set Default
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditAddress(addr)}
                      className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
                      aria-label="Edit address"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr._id)}
                      className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                      aria-label="Delete address"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {showAddrModal && (
            <form
              onSubmit={handleAddrSubmit}
              className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              <select
                value={addrForm.label}
                onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none"
              >
                <option value="Home">Home</option>
                <option value="Work">Work</option>
                <option value="Other">Other</option>
              </select>
              <input
                required
                placeholder="Recipient Name"
                value={addrForm.fullName}
                onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })}
                className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none"
              />
              <input
                required
                placeholder="Phone"
                value={addrForm.phone}
                onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none"
              />
              <input
                required
                placeholder="Street Address"
                value={addrForm.street}
                onChange={(e) => setAddrForm({ ...addrForm, street: e.target.value })}
                className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none"
              />
              <input
                placeholder="Apartment (optional)"
                value={addrForm.apartment}
                onChange={(e) => setAddrForm({ ...addrForm, apartment: e.target.value })}
                className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none"
              />
              <input
                required
                placeholder="City"
                value={addrForm.city}
                onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none"
              />
              <input
                required
                placeholder="State"
                value={addrForm.state}
                onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none"
              />
              <input
                required
                placeholder="Postal Code"
                value={addrForm.postalCode}
                onChange={(e) => setAddrForm({ ...addrForm, postalCode: e.target.value })}
                className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none"
              />
              <label className="sm:col-span-2 flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={addrForm.isDefault}
                  onChange={(e) => setAddrForm({ ...addrForm, isDefault: e.target.checked })}
                />
                Set as default delivery address
              </label>
              <div className="sm:col-span-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddrModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#4F46E5] text-white text-xs font-semibold"
                >
                  {editingId ? 'Update Address' : 'Save Address'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
