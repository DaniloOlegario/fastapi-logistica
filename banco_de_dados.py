import models
from database import engine

def criar_banco_se_nao_existir():
    models.Base.metadata.create_all(bind=engine)
    print("Banco de dados criado com sucesso.")

if __name__ == "__main__":
    criar_banco_se_nao_existir()