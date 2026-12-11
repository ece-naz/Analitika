# Analitika — Veriyi Analiz Et, Geleceği Modelle

Analitika, veri bilimi ve yapay zeka öğrencileri için geliştirilmiş; proje paylaşımı, otomatik CSV EDA analizi, Jupyter Notebook önizleme, veri seti havuzu, takım kurma ve topluluk sohbeti sunan modern (dark-mode) bir sosyal araştırma platformudur.

## Özellikler

- **Kimlik Doğrulama & Sosyal Bağlantı:** JWT + `bcrypt` tabanlı kayıt/giriş, şifre değiştirme, **GitHub ile Devam Et** (public repo senkronizasyonu + tek tıkla akışta paylaşma) ve **LinkedIn** profil bağlantısı.
- **Etkileşimli Ana Akış:** Proje paylaşma, düzenleme, silme, beğenme, yorum yapma, **Kaydedilenler (Bookmark)**, kategori ve `#etiket` filtreleme, canlı arama ve bildirim çanı.
- **Otomatik CSV EDA & Çoklu Dosya Önizleyici:** Yüklenen `.csv` dosyalarından otomatik satır/sütun sayısı, doluluk yüzdesi, eksik/tekil değer grafiği (Recharts) ve sayısal özetler; ayrıca `.ipynb` (Jupyter Notebook), `.md`, `.txt` ve `.json` tarayıcı önizlemesi.
- **Eğitim & Veri Seti Havuzu:** Kategorilere göre filtrelenebilir veri seti ve ders notu kütüphanesi.
- **Kaggle & Takım + Topluluk Sohbeti:** Takım ilanları, başvuru sistemi ve kanallı topluluk sohbet odaları.
- **Teknofest & Yarışma Takvimi:** Dinamik etkinlik ve yarışma takvimi.
- **Kullanıcı Profili:** Üniversite, ilgi alanları, biyografi, istatistikler, bağlı GitHub/LinkedIn hesapları ve profil düzenleme.

## Teknoloji Yığını

- **Frontend:** React 18, Vite, Tailwind CSS, Recharts, Lucide React
- **Backend:** Python, FastAPI, Uvicorn, SQLAlchemy (SQLite), PyJWT, Bcrypt

## Kurulum ve Çalıştırma

### Gereksinimler
- Python 3.9+
- Node.js 18+ & npm

### 1. Frontend'i Derleme
```bash
cd frontend
npm install
npm run build
```
Bu komut üretim dosyalarını otomatik olarak `backend/static/` klasörüne çıkarır.

### 2. Backend'i Başlatma
```bash
cd backend
python -m venv venv
# Windows:
venv\Scripts\activate
# macOS / Linux:
# source venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 8000
```
Uygulama **http://127.0.0.1:8000** adresinde hem API hem de arayüz olarak tek sunucuda açılır.

### Geliştirme Modu (Hot Reload)
- Terminal 1 (`backend/`): `uvicorn main:app --reload --port 8000`
- Terminal 2 (`frontend/`): `npm run dev` (Vite proxy tüm API isteklerini otomatik olarak `127.0.0.1:8000` adresine yönlendirir)

### Opsiyonel Ortam Değişkenleri (`.env`)
- `ANALITIKA_SECRET_KEY`: Üretim ortamı JWT gizli anahtarı
- `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`: Gerçek GitHub OAuth2 için
- `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET`: Gerçek LinkedIn OAuth2 için
