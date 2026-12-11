import React, { useState } from 'react';
import { BarChart2, Eye, EyeOff, Loader2, Github, Linkedin, X } from 'lucide-react';

const Login = ({ onLoginSuccess }) => {
  const [isRegister, setIsRegister] = useState(false);
  const [formData, setFormData] = useState({ 
    username: '', 
    email: '', 
    password: '', 
    university: '', 
    fields_of_interest: '' 
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [socialModal, setSocialModal] = useState(null); // 'github' | 'linkedin' | null
  const [socialHandle, setSocialHandle] = useState('');
  const [socialEmail, setSocialEmail] = useState('');
  const [socialUni, setSocialUni] = useState('');
  const [socialLoading, setSocialLoading] = useState(false);

  const handleSocialLogin = async (e) => {
    e.preventDefault();
    if (!socialHandle.trim() || !socialModal) return;
    setSocialLoading(true);
    setError('');
    try {
      const res = await fetch('/auth/social-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: socialModal,
          handle_or_url: socialHandle.trim(),
          email: socialEmail.trim(),
          university: socialUni.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Bağlantı başarısız oldu.');
      localStorage.setItem('analitika_token', data.access_token);
      localStorage.setItem('analitika_user', JSON.stringify(data.user));
      onLoginSuccess(data.user);
    } catch (err) {
      setError(err.message);
      triggerShake();
    } finally {
      setSocialLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (error) setError('');
  };

  const triggerShake = () => {
    setShaking(true);
    setTimeout(() => setShaking(false), 500);
  };

  const validateForm = () => {
    if (!formData.email.includes('@')) {
      setError('Geçerli bir e-posta adresi giriniz.');
      triggerShake();
      return false;
    }
    if (formData.password.length < 6) {
      setError('Şifreniz en az 6 karakter olmalıdır.');
      triggerShake();
      return false;
    }
    if (isRegister && !formData.username) {
      setError('Lütfen adınızı ve soyadınızı giriniz.');
      triggerShake();
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!validateForm()) return;

    setLoading(true);
    try {
      if (isRegister) {
        const res = await fetch('/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData)
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || 'Kayıt başarısız oldu.');
        await performLogin(formData.email, formData.password);
      } else {
        await performLogin(formData.email, formData.password);
      }
    } catch (err) {
      setError(err.message);
      triggerShake();
    } finally {
      setLoading(false);
    }
  };

  const performLogin = async (email, password) => {
    const params = new URLSearchParams();
    params.append('username', email);
    params.append('password', password);

    const res = await fetch('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || 'Giriş başarısız oldu.');
    
    localStorage.setItem('analitika_token', data.access_token);
    localStorage.setItem('analitika_user', JSON.stringify(data.user));
    onLoginSuccess(data.user);
  };

  return (
    <div className="min-h-screen bg-black flex flex-col justify-center items-center text-white px-4 animate-fade-in">
      {/* Logo & Brand */}
      <div className="flex flex-col items-center mb-10">
        <div className="bg-gradient-to-tr from-[#f09433] via-[#dc2743] via-[#cc2366] via-[#bc1888] to-[#8a3ab9] p-3 rounded-2xl mb-4 shadow-lg shadow-purple-500/20">
          <BarChart2 className="w-10 h-10 text-white" />
        </div>
        <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
          Analitika
        </h1>
        <p className="text-gray-500 text-sm mt-2">Geleceği verilerle modelle</p>
      </div>
      
      {/* Main Login Card */}
      <div className={`w-full max-w-[350px] space-y-3 ${shaking ? 'animate-shake' : ''}`}>
        <div className="bg-[#121212] border border-[#262626] p-8 pb-10 rounded-sm">
          <h2 className="text-xl font-semibold mb-8 text-center text-gray-200">
            {isRegister ? "Kayıt Ol" : "Giriş Yap"}
          </h2>
          
          <form onSubmit={handleSubmit} className="space-y-2">
            {isRegister && (
              <>
                <input required name="username" placeholder="Ad Soyad" onChange={handleChange} className="insta-input" />
                <input required name="university" placeholder="Üniversite" onChange={handleChange} className="insta-input" />
                <input required name="fields_of_interest" placeholder="İlgi Alanları" onChange={handleChange} className="insta-input" />
              </>
            )}
            <input required type="email" name="email" placeholder="E-posta" onChange={handleChange} className="insta-input" />
            
            <div className="relative">
              <input 
                required 
                type={showPassword ? "text" : "password"} 
                name="password" 
                placeholder="Şifre" 
                onChange={handleChange} 
                className="insta-input pr-10" 
              />
              <button 
                type="button" 
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            
            <button 
              type="submit" 
              disabled={loading} 
              className="insta-button flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  İşleniyor...
                </>
              ) : (isRegister ? "Kaydol" : "Giriş Yap")}
            </button>
          </form>

          {error && (
            <div className="mt-6 text-[#ed4956] text-xs text-center font-medium animate-fade-in">
              {error}
            </div>
          )}

          {!isRegister && (
            <div className="mt-6 flex items-center">
              <div className="flex-1 border-t border-[#262626]"></div>
              <span className="px-4 text-[13px] font-semibold text-[#8e8e8e]">VEYA</span>
              <div className="flex-1 border-t border-[#262626]"></div>
            </div>
          )}

          {/* GitHub & LinkedIn ile Devam Et */}
          <div className="mt-5 space-y-2.5">
            <button
              type="button"
              onClick={() => { setSocialModal('github'); setSocialHandle(''); setError(''); }}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#24292e] hover:bg-[#2f363d] text-white text-xs font-semibold border border-gray-700 transition"
            >
              <Github className="w-4 h-4" /> GitHub ile Devam Et
            </button>
            <button
              type="button"
              onClick={() => { setSocialModal('linkedin'); setSocialHandle(''); setError(''); }}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#0A66C2] hover:bg-[#004182] text-white text-xs font-semibold transition"
            >
              <Linkedin className="w-4 h-4" /> LinkedIn ile Devam Et
            </button>
          </div>
        </div>

        {/* Hızlı GitHub / LinkedIn Bağlantı Modalı */}
        {socialModal && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-[#121212] border border-gray-700 rounded-2xl p-6 w-full max-w-sm relative">
              <button
                type="button"
                onClick={() => setSocialModal(null)}
                className="absolute top-4 right-4 text-gray-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2.5 mb-4">
                {socialModal === 'github' ? (
                  <Github className="w-6 h-6 text-white" />
                ) : (
                  <Linkedin className="w-6 h-6 text-[#0A66C2]" />
                )}
                <h3 className="text-lg font-bold text-white">
                  {socialModal === 'github' ? 'GitHub ile Bağlan' : 'LinkedIn ile Bağlan'}
                </h3>
              </div>
              <p className="text-xs text-gray-400 mb-4">
                {socialModal === 'github'
                  ? 'GitHub kullanıcı adınızı girin; profiliniz ve public repolarınız otomatik senkronize edilsin.'
                  : 'LinkedIn profil linkinizi veya kullanıcı adınızı girerek hesabınızı bağlayın.'}
              </p>
              <form onSubmit={handleSocialLogin} className="space-y-3">
                <input
                  required
                  type="text"
                  value={socialHandle}
                  onChange={(e) => setSocialHandle(e.target.value)}
                  placeholder={socialModal === 'github' ? 'GitHub kullanıcı adı (örn: torvalds)' : 'linkedin.com/in/kullanici-adi'}
                  className="insta-input"
                />
                <input
                  type="email"
                  value={socialEmail}
                  onChange={(e) => setSocialEmail(e.target.value)}
                  placeholder="E-posta (Opsiyonel)"
                  className="insta-input"
                />
                <input
                  type="text"
                  value={socialUni}
                  onChange={(e) => setSocialUni(e.target.value)}
                  placeholder="Üniversite (Opsiyonel)"
                  className="insta-input"
                />
                <button
                  type="submit"
                  disabled={socialLoading}
                  className={`w-full py-2.5 rounded-lg text-xs font-bold text-white transition flex items-center justify-center gap-2 ${
                    socialModal === 'github' ? 'bg-gray-800 hover:bg-gray-700 border border-gray-600' : 'bg-[#0A66C2] hover:bg-[#004182]'
                  }`}
                >
                  {socialLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  {socialLoading ? 'Bağlanıyor...' : 'Bağlan ve Giriş Yap'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Switch Login/Register Card */}
        <div className="bg-[#121212] border border-[#262626] p-5 text-center text-sm">
          {isRegister ? "Bir hesabın var mı?" : "Hesabın yok mu?"}
          <button 
            onClick={() => { setIsRegister(!isRegister); setError(''); }} 
            className="text-[#0095f6] ml-1 font-semibold hover:text-[#1877f2] transition"
          >
            {isRegister ? "Giriş yap" : "Kaydol"}
          </button>
        </div>

        {/* App Links Placeholder */}
        <div className="text-center pt-2">
          <p className="text-sm text-gray-400">Uygulamayı indir.</p>
          <div className="flex justify-center gap-2 mt-4">
            <div className="bg-[#262626] h-10 w-32 rounded flex items-center justify-center text-[10px] text-gray-400 border border-[#363636]">App Store</div>
            <div className="bg-[#262626] h-10 w-32 rounded flex items-center justify-center text-[10px] text-gray-400 border border-[#363636]">Google Play</div>
          </div>
        </div>
      </div>

      {/* Footer Footer */}
      <footer className="mt-auto py-8 text-[12px] text-[#8e8e8e] flex flex-wrap justify-center gap-x-4 gap-y-2 uppercase max-w-2xl text-center">
        <span>Hakkımızda</span>
        <span>Yardım</span>
        <span>Basın</span>
        <span>API</span>
        <span>Gizlilik</span>
        <span>Koşullar</span>
        <span>Konumlar</span>
        <span>Dil</span>
        <span className="normal-case mt-2 w-full">© 2026 ANALITIKA FROM GOOGLE DEEPMIND</span>
      </footer>
    </div>
  );
};

export default Login;

