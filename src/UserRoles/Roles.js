import React from 'react'
import Navbar from '../Components/Navbar'


// This is currently not used , only showing info this page can be removed later 
function Roles() {
  return (
    <>
    <Navbar/> 
    <header className="bg-white shadow">
                <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
                    <h1 className="text-3xl font-bold tracking-tight text-gray-900">User Roles
                    </h1>

                </div>
            </header>
          {/* <div className="roles-heading">Roles</div>s */}
        <div className='table-wrapper'>
        <table className="fl-table">
          <thead>
          <tr className="trtable">
            <th>Users</th>
            <th>Contact</th>
            <th>Roles</th>
          </tr>
          </thead>
          <tr className="trtable">
            <td>Himanshu</td>
            <td>Vaaan</td>
            <td>Admin</td>
          </tr>
          <tr className="trtable">
            <td>Deepanshu</td>
            <td>Vaaan</td>
            <td>Admin</td>
          </tr>
        </table>
        </div>
    </>
    
  )
}

export default Roles




//.................................................................................................................


//.................................FINAL CODE......................................................



// import React from 'react'
// import Navbar from '../Components/Navbar'


// // This is currently not used , only showing info this page can be removed later 
// function Roles() {
//   return (
//     <>
//     <Navbar/> 
//     <header className="bg-white shadow">
//                 <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
//                     <h1 className="text-3xl font-bold tracking-tight text-gray-900">User Roles
//                     </h1>

//                 </div>
//             </header>
//           {/* <div className="roles-heading">Roles</div>s */}
//         <div className='table-wrapper'>
//         <table className="fl-table">
//           <thead>
//           <tr className="trtable">
//             <th>Users</th>
//             <th>Contact</th>
//             <th>Roles</th>
//           </tr>
//           </thead>
//           <tr className="trtable">
//             <td>Himanshu</td>
//             <td>Vaaan</td>
//             <td>Admin</td>
//           </tr>
//           <tr className="trtable">
//             <td>Deepanshu</td>
//             <td>Vaaan</td>
//             <td>Admin</td>
//           </tr>
//         </table>
//         </div>
//     </>
    
//   )
// }

// export default Roles