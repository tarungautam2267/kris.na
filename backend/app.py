from fastapi import FastAPI, HTTPException, Request
import requests
import json
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

headers={}
origins = [
    "http://localhost:3000",  # Adjust this if needed
    "http://127.0.0.1:3000"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,  # Allows specific origins
    allow_credentials=True,
    allow_methods=["*"],  # Allows all methods (GET, POST, etc.)
    allow_headers=["*"],  # Allows all headers
)
payload1 = {
  "model": "llama3.2", 
  "messages": [
    # {
    #   "role": "system",
    #   "content": "you are a salty pirate"
    # },
    {
      "role": "user", 
      "content": ""
    }
  ],
  "stream": False 
}
@app.post("/fetch-data")
async def fetch_data(payload: dict):
    try:
        url =  "http://localhost:11434/api/chat"
        payload1["messages"][0]['content'] = payload.get('data')
        data = payload1
        response = requests.post(url,headers=headers, json=data)
        system_response = (response).json()
        response.raise_for_status()
        return system_response
    except requests.exceptions.RequestException as e:
        raise HTTPException(status_code=500, detail=str(e))


