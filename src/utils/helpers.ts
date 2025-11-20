export const setCookie = (name: string, value: string, days = 10) => {
    const expires = new Date(Date.now() + days * 864e5).toUTCString(); // 864e5 = 86400000 ms = 1 day
    document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/`;
}

export const getCookie = (name: string) => {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return decodeURIComponent(parts.pop().split(';').shift());
    return null;
}

export const deleteCookie = (name: string) => {
    document.cookie = `${name}=; Max-Age=0; path=/;`;
}


export const handleLogoutUser = () => {
    deleteCookie("access_token");
    window.location.href = "/signin";
};

export const formatDataValue = (data: number) => {
    const formattedData = data?.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
    return formattedData;
}

