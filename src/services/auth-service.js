import api, { markAuthSessionActive } from "./request-interceptor";

  export const AuthService = {

    async login(email, password) {
        let data = { "email" : email,
            "password":  password
        }
        try {
            return await api
                .post("/api/v1/auth/login", data)
                .then(response => {
                    // Clear interceptor lock from logout / expired-session redirect
                    markAuthSessionActive();
                    return response;
                })
                .catch(error => {
                    throw error;
                });
        } catch (e) {
            throw e;
        }
    },

    async logout() {
        
        try {
            return await api
                .post("/api/v1/auth/logout")
                .then(response => {
                    return response;
                })
                .catch(error => {
                    throw error;
                });
        } catch (e) {
            throw e;
        }
    }
  }
