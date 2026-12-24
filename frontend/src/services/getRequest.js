export default async function getRequest(endPoint) {


    const token  = localStorage.getItem('token')
    // console.log(data, token)

    const res = await fetch(endPoint, {
        method: 'GET',
        headers: {
            token: token,
            'Content-type': 'application/json'
        },
    })

    if (res.status === 401 && token && !endPoint.startsWith('/api/auth/')) {
        localStorage.removeItem('token')
        window.location.assign('/login')
    }
    const response = await res.json().catch(() => ({status:res.status,message:'Unexpected server response.'}))

    // console.log('get request', response)

    return response
}