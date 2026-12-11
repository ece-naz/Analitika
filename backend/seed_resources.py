import sqlite3
import os
import secrets
import bcrypt

def get_password_hash(password: str):
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def seed():
    db_path = "analitika.db"
    conn = sqlite3.connect(db_path)
    cur = conn.cursor()

    # 1. Create System User
    system_user_email = "system@analitika.ai"
    cur.execute("SELECT id FROM users WHERE email = ?", (system_user_email,))
    user = cur.fetchone()
    
    if not user:
        hashed_pwd = get_password_hash(secrets.token_urlsafe(24))
        cur.execute("""
            INSERT INTO users (username, email, hashed_password, university, fields_of_interest, avatar_url)
            VALUES (?, ?, ?, ?, ?, ?)
        """, ("Analitika", system_user_email, hashed_pwd, "Analitika AI Koruyucuları", "AI, Data Science, Education", "https://api.dicebear.com/7.x/bottts/svg?seed=analitika"))
        user_id = cur.lastrowid
    else:
        user_id = user[0]

    # 2. Resources Data
    resources = [
        # Yarışmalar
        ("TEKNOFEST 2026 Başvuruları Başladı!", 
         "🚀 Türkiye'nin en büyük teknoloji festivali TEKNOFEST 2026, bu yıl Şanlıurfa'da! İnsansız Hava Araçlarından Sağlıkta Yapay Zekaya kadar 40'tan fazla kategoride yarışma başvuruları devam ediyor.\n\n📅 Son Başvuru: 28 Şubat 2026\n📍 Yer: Şanlıurfa GAP Havalimanı\n🔗 Detaylar için: https://www.teknofest.org", 
         "https://www.teknofest.org"),
        
        ("Kaggle: Home Credit - Credit Risk Model Stability",
         "📊 Finansal veri bilimi meraklıları için harika bir yarışma! Binlerce veri bilimci arasından sıyrılıp gerçek dünya kredi risk modellerini geliştirin.\n\n🏆 Toplam Ödül: $100,000\n🔗 Katılmak için: https://www.kaggle.com/competitions/home-credit-credit-risk-model-stability",
         "https://www.kaggle.com/competitions"),

        # Eğitim & Makale
        ("Andrew Ng - Machine Learning Specialization (Yenilendi)",
         "🎓 Veri biliminin duayeni Andrew Ng'in efsanevi kursu tamamen modern kütüphanelerle yenilendi. Python, TensorFlow ve Scikit-learn ile veri bilimine giriş yapmak için en iyi başlangıç noktası.\n\n🔗 Kurs Linki: https://www.coursera.org/specializations/machine-learning-introduction",
         "https://www.coursera.org"),

        ("Neural Networks: Zero to Hero (Andrej Karpathy)",
         "🧠 OpenAI kurucularından Andrej Karpathy tarafından hazırlanan bu seri, Sinir Ağlarının temellerini en alt seviyeden başlayarak mükemmel bir şekilde öğretiyor.\n\n📽️ YouTube Playlist: https://www.youtube.com/playlist?list=PLAqhIrjkxbuWI23v9cThsA9GvCAHudZ92",
         "https://www.youtube.com/@AndrejKarpathy"),

        # Haberler
        ("Türkiye Yapay Zeka Haritası 2026 Yayınlandı",
         "📍 TRAI (Türkiye Yapay Zeka İnisiyatifi) tarafından hazırlanan 2026 güncel ekosistem haritası yayında. Türkiye'deki yapay zeka girişimlerinin sayısı %40 oranında arttı.\n\n📌 Haberin devamı: https://turkiye.ai",
         "https://turkiye.ai"),

        ("BİLGE: Türkiye'nin Yerli Dil Modeli Duyuruldu",
         "🇹🇷 TÜBİTAK BİLGEM tarafından geliştirilen BİLGE (Büyük Dil Modelleri Geliştirme Projesi) ilk sonuçlarını verdi. Türkçe dil bilgisi ve kültürel bağlamda üstün başarı sergiliyor.\n\n🔗 Detaylar: https://tubitak.gov.tr",
         "https://tubitak.gov.tr"),

        ("Webtekno: AI Destekli Robotlar Evimize mi Giriyor?",
         "🤖 CES 2026'da tanıtılan yeni ev robotları, LLM entegrasyonu sayesinde artık bizimle doğal dilde konuşup ev işlerinde aktif rol alabiliyor.\n\n📰 Haberin devamı: https://www.webtekno.com/yapay-zeka",
         "https://www.webtekno.com"),

        # Söyleşi & Podcast
        ("Lex Fridman Podcast: OpenAI ve AGI'nin Geleceği",
         "🎙️ Lex Fridman, OpenAI mühendisleriyle yapay zekanın 2030 vizyonunu konuştu. Akıl yürütme yetenekleri ve güvenli yapay zeka üzerine derin bir sohbet.\n\n🎧 Dinle: https://lexfridman.com/podcast",
         "https://lexfridman.com"),

        ("Gelecek Bilimde: Veri Bilimci Olmak mı, Mühendisi Olmak mı?",
         "🎥 Türkiye'nin popüler bilim kanallarından Gelecek Bilimde, sektördeki yeni trendleri ve kariyer yollarını uzmanlarıyla tartışıyor.\n\n📽️ İzle: https://gelecekbilimde.net",
         "https://gelecekbilimde.net"),

        ("Fast.ai: Practical Deep Learning for Coders",
         "📦 Jeremy Howard tarafından hazırlanan 'Hızlıdan Derine' öğrenme kursu, kod yazarak yapay zeka öğrenmek isteyenler için rakipsiz bir kaynak.\n\n🔗 Ücretsiz Erişim: https://www.fast.ai/",
         "https://www.fast.ai/"),

        ("TÜBİTAK 2242 Üniversite Öğrencileri Araştırma Projeleri",
         "🏫 Üniversite öğrencilerine yönelik araştırma projeleri yarışması başvuruları açıldı. Akıllı şehirler, savunma sanayii ve çevre kategorilerinde başvurunu yap!\n\n📅 Son Tarih: 15 Mayıs 2026\n🔗 Başvuru: https://tubitak.gov.tr/tr/yarismalar",
         "https://tubitak.gov.tr")
    ]

    for title, desc, url in resources:
        cur.execute("""
            INSERT INTO projects (user_id, title, description, github_url, created_at)
            VALUES (?, ?, ?, ?, ?)
        """, (user_id, title, desc, url, "2026-04-18 10:00:00"))

    conn.commit()
    conn.close()
    print("Seed tamamlandı! 11 gerçek kaynak eklendi.")

if __name__ == "__main__":
    seed()
