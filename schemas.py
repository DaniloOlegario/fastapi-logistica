from pydantic import BaseModel
from typing import Optional
from datetime import datetime

# Schema para criar um novo caminhão
class CaminhaoCreate(BaseModel):
    placa: str
    capacidade_maxima: int
    paletes_carregados: int
    entrada_cd: Optional[datetime] = None
    saida_cd: Optional[datetime] = None

# Schema para atualizar um caminhão
class CaminhaoUpdate(BaseModel):
    paletes_carregados: Optional[int] = None
    entrada_cd: Optional[datetime] = None
    saida_cd: Optional[datetime] = None

# Schema para a resposta da API
class Caminhao(BaseModel):
    id: int
    placa: str
    capacidade_maxima: int
    paletes_carregados: int
    status: str
    cor_status: str
    porcentagem_carregamento: int
    status_cd: str
    entrada_cd: Optional[datetime]
    saida_cd: Optional[datetime]

    class Config:
        from_attributes = True