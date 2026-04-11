const API_BASE_URL_OAuth2 = 'http://localhost:8080';

function loginWithGoogle() {
    window.location.href = `${API_BASE_URL_OAuth2}/oauth2/authorization/google`;
}

function loginWithFacebook() {
    window.location.href = `${API_BASE_URL_OAuth2}/oauth2/authorization/facebook`;
}