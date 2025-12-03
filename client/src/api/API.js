import axios from "axios";

const API = axios.create({
  baseURL: "http://localhost:3000",
});

//  Ajouter le token JWT à chaque requête si présent dans le localStorage (JWT token'ını otomatik olarak header'a ekliyor)
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

export default API;
