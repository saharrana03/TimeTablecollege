export default async function uploadFile(endPoint, data) {

    const token = localStorage.getItem('token');

    const res = await fetch(endPoint, {
        method: 'POST',
        headers: {
            token: token,
        },
        body: data
    });

    if (res.status === 401 && token && !endPoint.startsWith('/api/auth/')) {
        localStorage.removeItem('token')
        window.location.assign('/login')
    }
    const response = await res.json().catch(() => ({status:res.status,message:'Unexpected server response.'}));

    // console.log(response)

    return { ...response, status: res.status }
}