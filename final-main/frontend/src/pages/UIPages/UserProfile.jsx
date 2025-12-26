import React, { useState, useEffect } from 'react';
import { User, Mail, Save, ShoppingBag, Lock, Camera, Star, CreditCard, Activity, Home } from 'lucide-react';
import axios from 'axios';
import { Link } from 'react-router-dom';

const UserProfile = () => { 
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });
  
  const token = localStorage.getItem('token'); 
  const userId = currentUser ? currentUser._id : null;
 
  const [formData, setFormData] = useState({
    username: currentUser?.username || '',
    email: currentUser?.email || '',
    soDuTaiKhoan: currentUser?.soDuTaiKhoan || 0,
    diemTinNhiem: currentUser?.diemTinNhiem || 0,
    trangThai: currentUser?.trangThai || 'Online'
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });  
 
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount || 0);
  };

  useEffect(() => {
    if (!userId || !token) return;

    const fetchUserData = async () => {
      try { 
        const res = await axios.get(`http://localhost:5555/accounts/${userId}`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        
        if (res.data) {
          const userData = res.data;
          setFormData({
            username: userData.username || '',
            email: userData.email || '',
            soDuTaiKhoan: userData.soDuTaiKhoan || 0,
            diemTinNhiem: userData.diemTinNhiem || 0,
            trangThai: userData.trangThai || 'Online'
          });

          const updatedStorage = { ...currentUser, ...userData };
          localStorage.setItem('user', JSON.stringify(updatedStorage));
          setCurrentUser(updatedStorage);
        }
      } catch (error) {
        console.error(error); 
      }
    };

    fetchUserData();
  }, [userId, token]); 

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };
 
  const handleUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    try { 
      const payload = {
        username: formData.username
      };

      const res = await axios.put(`http://localhost:5555/accounts/${userId}`, payload, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const updatedUserFromDB = res.data.data;
      
      const newStorageData = {
        ...currentUser,
        ...updatedUserFromDB
      };
      localStorage.setItem('user', JSON.stringify(newStorageData));
      setCurrentUser(newStorageData);
      
      setFormData(prev => ({
        ...prev,
        username: updatedUserFromDB.username || '',
        email: updatedUserFromDB.email || prev.email,
      }));

      setMessage({ type: 'success', text: 'Cập nhật tên hiển thị thành công!' });
      
      setTimeout(() => {
        setMessage({ type: '', text: '' });
      }, 3000);
    
    } catch (error) {
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.message || 'Có lỗi xảy ra, vui lòng thử lại.' 
      });
    } finally {
      setLoading(false);
    }
  };

  if (!currentUser) return <div className="p-10 text-center">Vui lòng đăng nhập để xem hồ sơ.</div>;

  return (
    <div className="bg-gray-100 min-h-screen py-10 px-4">
      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-6">
          
        <div className="md:col-span-1">
          <div className="bg-white rounded-lg shadow-md p-6 text-center mb-6">
            <div className="relative inline-block">
                <div className="w-24 h-24 bg-gray-200 rounded-full mx-auto flex items-center justify-center border-4 border-white shadow-sm overflow-hidden"> 
                    <User size={48} className="text-gray-400" />
                </div>
                <button type="button" className="absolute bottom-0 right-0 bg-gray-800 text-white p-1.5 rounded-full hover:bg-black transition">
                    <Camera size={14} />
                </button>
            </div>
            <h2 className="mt-4 font-bold text-gray-800 text-lg">{formData.username}</h2>
            <p className="text-sm text-gray-500">{formData.email}</p>
            <div className="mt-3 inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
               {formData.trangThai}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <nav className="flex flex-col">
              <Link to="/" className="flex items-center gap-3 px-6 py-4 text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition border-b border-gray-100">
                <Home size={18} /> Về trang chủ
              </Link>
              <Link to="/profile" className="flex items-center gap-3 px-6 py-4 bg-blue-50 text-blue-600 border-l-4 border-blue-600 font-medium">
                <User size={18} /> Thông tin tài khoản
              </Link>
              <Link to="/userorder" className="flex items-center gap-3 px-6 py-4 text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition">
                <ShoppingBag size={18} /> Lịch sử đơn hàng
              </Link>
              <Link to="/change-password" className="flex items-center gap-3 px-6 py-4 text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition">
                <Lock size={18} /> Đổi mật khẩu
              </Link>
            </nav>
          </div>
        </div>
 
        <div className="md:col-span-3">
          <div className="bg-white rounded-lg shadow-md p-8">
            <h1 className="text-2xl font-bold text-gray-800 mb-6 border-b pb-4">Hồ sơ của tôi</h1>
 
            {message.text && (
                <div className={`mb-4 p-3 rounded text-sm ${message.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {message.text}
                </div>
            )}

            <form onSubmit={handleUpdate}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Họ và tên</label>
                  <div className="relative">
                    <User className="absolute left-3 top-2.5 text-gray-400" size={18} />
                    <input 
                      type="text" 
                      name="username"
                      value={formData.username}
                      onChange={handleChange}
                      className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                      placeholder="Nhập họ tên"
                      required
                    />
                  </div>
                </div>
 
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-2.5 text-gray-400" size={18} />
                    <input 
                      type="email" 
                      value={formData.email}
                      disabled
                      className="w-full pl-10 pr-4 py-2 border bg-gray-100 rounded-lg text-gray-500 cursor-not-allowed"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Số dư tài khoản</label>
                  <div className="relative">
                    <CreditCard className="absolute left-3 top-2.5 text-green-600" size={18} />
                    <input 
                      type="text" 
                      value={formatCurrency(formData.soDuTaiKhoan)}
                      disabled
                      className="w-full pl-10 pr-4 py-2 border bg-green-50 rounded-lg text-green-700 font-bold cursor-not-allowed"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Điểm tín nhiệm</label>
                  <div className="relative">
                    <Star className="absolute left-3 top-2.5 text-yellow-500" size={18} />
                    <input 
                      type="text" 
                      value={formData.diemTinNhiem}
                      disabled
                      className="w-full pl-10 pr-4 py-2 border bg-yellow-50 rounded-lg text-yellow-700 font-bold cursor-not-allowed"
                    />
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Trạng thái hoạt động</label>
                  <div className="relative">
                    <Activity className="absolute left-3 top-2.5 text-gray-400" size={18} />
                    <input 
                      type="text" 
                      value={formData.trangThai}
                      disabled
                      className="w-full pl-10 pr-4 py-2 border bg-gray-100 rounded-lg text-gray-600 cursor-not-allowed"
                    />
                  </div>
                </div>

              </div> 
              
              <div className="mt-8 flex justify-end">
                <button 
                    type="submit" 
                    disabled={loading}
                    className="flex items-center gap-2 bg-gray-900 text-white px-6 py-2.5 rounded-lg hover:bg-gray-700 transition shadow-lg disabled:bg-gray-400"
                >
                    {loading ? 'Đang lưu...' : (
                        <>
                            <Save size={18} /> Lưu tên hiển thị
                        </>
                    )}
                </button>
              </div>

            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserProfile;