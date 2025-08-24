from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
import models, schemas, database
from typing import Optional
import os

app = FastAPI()

# Configuração do CORS
origins = ["*"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Dependência do Banco de Dados
def get_db():
    db = database.SessionLocal()
    try:
        yield db
    finally:
        db.close()

# --- Rotas da API (Primeiro) ---

@app.get("/caminhoes/", response_model=list[schemas.Caminhao])
def get_caminhoes(
    status: Optional[str] = None,
    cor_status: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(models.Caminhao).filter(models.Caminhao.status_cd == "Em CD")
    if status:
        query = query.filter(models.Caminhao.status == status)
    if cor_status:
        query = query.filter(models.Caminhao.cor_status == cor_status)
    caminhoes = query.all()
    return caminhoes

@app.post("/caminhoes/", response_model=schemas.Caminhao, status_code=status.HTTP_201_CREATED)
def create_caminhao(caminhao: schemas.CaminhaoCreate, db: Session = Depends(get_db)):
    try:
        caminhao_data = caminhao.dict()
        
        # Lógica para calcular status e porcentagem com base nos paletes carregados
        paletes_carregados = caminhao_data['paletes_carregados']
        capacidade_maxima = caminhao_data['capacidade_maxima']
        
        porcentagem = (paletes_carregados / capacidade_maxima) * 100
        caminhao_data['porcentagem_carregamento'] = int(porcentagem)

        if porcentagem >= 100:
            caminhao_data['status'] = "Carregado"
            caminhao_data['cor_status'] = "green"
        elif porcentagem > 0:
            caminhao_data['status'] = "Em Andamento"
            caminhao_data['cor_status'] = "yellow"
        else:
            caminhao_data['status'] = "Disponível"
            caminhao_data['cor_status'] = "gray"
        
        caminhao_data['status_cd'] = "Em CD"

        db_caminhao = models.Caminhao(**caminhao_data)
        
        db.add(db_caminhao)
        db.commit()
        db.refresh(db_caminhao)
        return db_caminhao
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Já existe um caminhão com esta placa.")

@app.put("/caminhoes/{placa}", response_model=schemas.Caminhao)
def update_caminhao(placa: str, caminhao: schemas.CaminhaoUpdate, db: Session = Depends(get_db)):
    db_caminhao = db.query(models.Caminhao).filter(models.Caminhao.placa == placa).first()
    if not db_caminhao:
        raise HTTPException(status_code=404, detail="Caminhão não encontrado.")
    if caminhao.paletes_carregados is not None:
        db_caminhao.paletes_carregados = caminhao.paletes_carregados
        porcentagem = (db_caminhao.paletes_carregados / db_caminhao.capacidade_maxima) * 100
        db_caminhao.porcentagem_carregamento = int(porcentagem)
        if porcentagem >= 100:
            db_caminhao.status = "Carregado"
            db_caminhao.cor_status = "green"
        elif porcentagem > 0:
            db_caminhao.status = "Em Andamento"
            db_caminhao.cor_status = "yellow"
        else:
            db_caminhao.status = "Disponível"
            db_caminhao.cor_status = "gray"
    if caminhao.entrada_cd is not None:
        db_caminhao.entrada_cd = caminhao.entrada_cd
    if caminhao.saida_cd is not None:
        db_caminhao.saida_cd = caminhao.saida_cd
    db.commit()
    db.refresh(db_caminhao)
    return db_caminhao

@app.delete("/caminhoes/{placa}", status_code=status.HTTP_204_NO_CONTENT)
def delete_caminhao(placa: str, db: Session = Depends(get_db)):
    db_caminhao = db.query(models.Caminhao).filter(models.Caminhao.placa == placa).first()
    if not db_caminhao:
        raise HTTPException(status_code=404, detail="Caminhão não encontrado.")
    db.delete(db_caminhao)
    db.commit()
    return {"message": "Caminhão excluído com sucesso."}

# --- Montagem dos arquivos estáticos (Última Linha) ---
app.mount("/", StaticFiles(directory=".", html=True), name="static")