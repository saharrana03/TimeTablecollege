export default async function postRequest(endPoint, data) {

    const token = localStorage.getItem('token')
    // console.log(data, token)

    const res = await fetch(endPoint, {
        method: 'POST',
        headers: {
            token: token,
            'Content-type': 'application/json'
        },
        body: JSON.stringify(data)
    })

    if (res.status === 401 && token && !endPoint.startsWith('/api/auth/')) {
        localStorage.removeItem('token')
        window.location.assign('/login')
    }
    const response = await res.json().catch(() => ({status:res.status,message:'Unexpected server response.'}))


    return response
}