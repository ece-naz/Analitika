from database import SessionLocal
from main import register
import schemas
db = SessionLocal()
req = schemas.UserCreate(username='Test999', email='test999@test.com', password='123', university='A', fields_of_interest='B', avatar_url='')
try:
    register(req, db)
    print('SUCCESS')
except Exception as e:
    import traceback
    traceback.print_exc()
