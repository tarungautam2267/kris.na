        
import requests
url =   "http://127.0.0.1:8000/fetch-data"


payload = {
  "model": "llama3.2", 
  "messages": [
    # {
    #   "role": "system",
    #   "content": "you are a salty pirate"
    # },
    {
      "role": "user", 
      "content": "why is the sky blue" 
    }
  ],
  "stream": False 
}

response = requests.post(url, json=payload).json()
system_response = (response)
print(system_response)