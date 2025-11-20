import React from "react";
import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
export default function Login(){
    const apiUrl = localStorage.getItem('api')
    const url = apiUrl+'license_key_enter/';
    // const url = 'http://192.168.0.15:3000/users/';

    const navigate = useNavigate();
    const [liscenseKey, setLiscenseKey] = useState("")
    function checkLiscense(event){
        event.preventDefault()
        const data = {
            "license_key": liscenseKey,
        }

        // let answer = usersData.map(user=>{
        //     if(user.username==data.username && user.password==data.password){
        //         return true;
        //     }
        // })
        // console.log(answer)
        // if(answer[0] == true || answer[1]==true){
        //     localStorage.clear();
        //         localStorage.setItem('user-token', "succeess");
        //         setTimeout(() => {
        //             navigate('/');
        //         }, 500);
        // }
        // else{
        //     alert("Incorrect Username or Password")
        // }
        if(localStorage.getItem('license')==='post'){
            
            axios.post(url, data).then(response => {
                const data = response.data;
                const token = data[0]
                // console.log(token)
                // if(token){
                //     alert("key recieved")
                //     return;
                // }
                localStorage.clear();
                localStorage.setItem('license-token', token);
                setTimeout(() => {
                    navigate('/');
                }, 500);
                console.log(response)
              }).catch(err => {
                console.log(err)
              })
        }
        else{
            axios.put(url, data).then(response => {
                const data = response.data;
                const token = data[0]
                console.log(token)
                // if(token){
                //     alert("key recieved")
                //     return;
                // }
                localStorage.clear();
                localStorage.setItem('license-token', token);
                setTimeout(() => {
                    navigate('/');
                }, 500);
                console.log(response)
              }).catch(err => {
                console.log(err)
              })
        }
    }

    return (
        <>
  <section className="bg-gray-900 h-screen">
  <div className="flex flex-col h-full items-center px-6 py-8 mr-auto ml-auto lg:py-0">
      {/* <a href="#" className="flex items-center mt-20 mb-8 text-8xl font-semibold text-white"> */}
      <img className="w-44 h-44 mr-2" src={process.env.PUBLIC_URL + 'VaaanLogo.png'} alt="VaaanInfra"/>
      {/* </a> */}
      <span className="text-white text-xl mb-8">Medusa - Vaaan Analytics Platform</span>
      <div className="w-full rounded-lg shadow border md:mt-0 sm:max-w-md xl:p-0 bg-gray-800 border-gray-700">
          <div className=" flex flex-col p-6 space-y-4 items-center justify-center md:space-y-6 sm:p-8">
              <h1 className="text-xl font-bold md:text-2xl text-white">
                  Enter Liscense Key
              </h1>
              <form className="flex flex-col items-center justify-center space-y-4 md:space-y-6 w-full" action="#">
                  <div className="w-full">
                      <input onChange={(e)=>{setLiscenseKey(e.target.value)}} type="text" name="email" id="email" className="border sm:text-sm rounded-lg block w-full p-2.5 bg-gray-700 border-gray-600 placeholder-gray-400 text-white focus:ring-blue-500 focus:border-blue-500" placeholder="XXXX-XXXX-XXXX-XXXX" required=""/>
                  </div> 
                  <button onClick={checkLiscense} type="submit" className="w-full text-white focus:ring-4 focus:outline-none font-medium rounded-lg text-sm px-5 py-2.5 text-center bg-blue-600 hover:bg-blue-700 focus:ring-primary-800">Validate</button>
                  {/* <p className="text-sm font-light text-gray-500 dark:text-gray-400">
                      Don’t have an account yet? <span onClick={()=>{changeAuthMode()}} className="font-medium hover:underline text-primary-500">Register here</span>
                  </p> */}
              </form>
          </div>
      </div>
  </div>
</section>
        </>
    )
}