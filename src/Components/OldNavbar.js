// import { Fragment } from 'react'
// import { Disclosure, Menu, Transition } from '@headlessui/react'
// import { Bars3Icon, BellIcon, XMarkIcon, VideoCameraIcon, UserIcon } from '@heroicons/react/24/outline'
// import { UserCircleIcon } from '@heroicons/react/24/solid'
// import { ChevronDownIcon } from '@heroicons/react/20/solid'
// import { Link } from 'react-router-dom'
// const navigation = [
//   // { name: 'Add Camera', href: '../AddCamera', current: false },
//   // { name: 'Live Streams', href: '../LiveStream', current: false },
//   // { name: 'Recordings', href: '../Recordings', current: false },

// ]

// function classNames(...classes) {
//   return classes.filter(Boolean).join(' ')
// }

// export default function Navbar() {
//   return (
//     <Disclosure as="nav" className="bg-gray-800">
//       {({ open }) => (
//         <>
//           <div className="mx-auto max-w-7xl px-2 sm:px-6 lg:px-8">
//             <div className="relative flex h-16 items-center justify-between">
//               <div className="absolute inset-y-0 left-0 flex items-center sm:hidden">
//                 {/* Mobile menu button*/}
//                 <Disclosure.Button className="inline-flex items-center justify-center rounded-md p-2 text-gray-400 hover:bg-gray-700 hover:text-white focus:outline-none focus:ring-2 focus:ring-inset focus:ring-white">
//                   <span className="sr-only">Open main menu</span>
//                   {open ? (
//                     <XMarkIcon className="block h-6 w-6" aria-hidden="true" />
//                   ) : (
//                     <Bars3Icon className="block h-6 w-6" aria-hidden="true" />
//                   )}
//                 </Disclosure.Button>
//               </div>
//               <div className="flex flex-1 items-center justify-center sm:items-stretch sm:justify-start">
//                 <div className="flex flex-shrink-0 items-center">
//                   <img
//                     className="block h-10 w-auto lg:hidden"
//                     src={process.env.PUBLIC_URL + 'VaaanLogo.png'}
//                     alt="Your Company"
//                   />
//                   <Link to="/">
//                     <img
//                       className="hidden h-10 w-auto lg:block"
//                       src={process.env.PUBLIC_URL + 'VaaanLogo.png'}
//                       alt="Your Company"
//                     />
//                   </Link>
//                 </div>
//                 <div className="hidden sm:ml-6 sm:block">
//                   <div className="flex space-x-4">
//                     <Menu as="div" className="relative inline-block text-left">
//                       <div>
//                         <Menu.Button className="inline-flex w-full justify-center gap-x-1.5 rounded-md bg-gray-800 px-3 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 hover:text-white">
//                           Config
//                           <ChevronDownIcon className="-mr-1 h-5 w-5 text-gray-400" aria-hidden="true" />
//                         </Menu.Button>
//                       </div>

//                       <Transition
//                         as={Fragment}
//                         enter="transition ease-out duration-100"
//                         enterFrom="transform opacity-0 scale-95"
//                         enterTo="transform opacity-100 scale-100"
//                         leave="transition ease-in duration-75"
//                         leaveFrom="transform opacity-100 scale-100"
//                         leaveTo="transform opacity-0 scale-95"
//                       >
//                         <Menu.Items className="absolute right-0 z-10 mt-2 w-56 origin-top-right rounded-md bg-white shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none">
//                           <div className="py-1">
//                             <Menu.Item>
//                               {({ active }) => (
//                                 <Link
//                                   to="/Users"
//                                   className={classNames(
//                                     active ? 'bg-gray-800 text-white' : 'text-gray-700',
//                                     'block px-4 py-2 text-sm'
//                                   )}
//                                 >
//                                   Users
//                                 </Link>
//                               )}
//                             </Menu.Item>
//                             <Menu.Item>
//                               {({ active }) => (
//                                 <Link
//                                   to="/VidsList"
//                                   className={classNames(
//                                     active ? 'bg-gray-800 text-white' : 'text-gray-700',
//                                     'block px-4 py-2 text-sm'
//                                   )}
//                                 >
//                                   Camera List
//                                 </Link>
//                               )}
//                             </Menu.Item>
//                           </div>
//                         </Menu.Items>
//                       </Transition>
//                     </Menu>
//                     <Menu as="div" className="relative inline-block text-left">
//                       <div>
//                         <Menu.Button className="inline-flex w-full justify-center gap-x-1.5 rounded-md bg-gray-800 px-3 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 hover:text-white">
//                           VMS
//                           <ChevronDownIcon className="-mr-1 h-5 w-5 text-gray-400" aria-hidden="true" />
//                         </Menu.Button>
//                       </div>

//                       <Transition
//                         as={Fragment}
//                         enter="transition ease-out duration-100"
//                         enterFrom="transform opacity-0 scale-95"
//                         enterTo="transform opacity-100 scale-100"
//                         leave="transition ease-in duration-75"
//                         leaveFrom="transform opacity-100 scale-100"
//                         leaveTo="transform opacity-0 scale-95"
//                       >
//                         <Menu.Items className="absolute right-0 z-10 mt-2 w-56 origin-top-right rounded-md bg-white shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none">
//                           <div className="py-1">
//                             <Menu.Item>
//                               {({ active }) => (
//                                 <Link
//                                   to="/Livestream"
//                                   className={classNames(
//                                     active ? 'bg-gray-800 text-white' : 'text-gray-700',
//                                     'block px-4 py-2 text-sm'
//                                   )}
//                                 >
//                                   Live Streams
//                                 </Link>
//                               )}
//                             </Menu.Item>
//                             <Menu.Item>
//                               {({ active }) => (
//                                 <Link
//                                   to="/Recordings"
//                                   className={classNames(
//                                     active ? 'bg-gray-800 text-white' : 'text-gray-700',
//                                     'block px-4 py-2 text-sm'
//                                   )}
//                                 >
//                                   Recordings
//                                 </Link>
//                               )}
//                             </Menu.Item>
//                             <Menu.Item>
//                               {({ active }) => (
//                                 <Link
//                                   to="/AddCamera"
//                                   className={classNames(
//                                     active ? 'bg-gray-800 text-white' : 'text-gray-700',
//                                     'block px-4 py-2 text-sm'
//                                   )}
//                                 >
//                                   Add Camera
//                                 </Link>
//                               )}
//                             </Menu.Item>
//                           </div>
//                         </Menu.Items>
//                       </Transition>
//                     </Menu>
//                     <Menu as="div" className="relative inline-block text-left">
//                       <div>
//                         <Menu.Button className="inline-flex w-full justify-center gap-x-1.5 rounded-md bg-gray-800 px-3 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 hover:text-white">
//                           VIDS
//                           <ChevronDownIcon className="-mr-1 h-5 w-5 text-gray-400" aria-hidden="true" />
//                         </Menu.Button>
//                       </div>

//                       <Transition
//                         as={Fragment}
//                         enter="transition ease-out duration-100"
//                         enterFrom="transform opacity-0 scale-95"
//                         enterTo="transform opacity-100 scale-100"
//                         leave="transition ease-in duration-75"
//                         leaveFrom="transform opacity-100 scale-100"
//                         leaveTo="transform opacity-0 scale-95"
//                       >
//                         <Menu.Items className="absolute right-0 z-10 mt-2 w-56 origin-top-right rounded-md bg-white shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none">
//                           <div className="py-1">
//                             <Menu.Item>
//                               {({ active }) => (
//                                 <Link
//                                   to="/VIDS"
//                                   className={classNames(
//                                     active ? 'bg-gray-800 text-white' : 'text-gray-700',
//                                     'block px-4 py-2 text-sm'
//                                   )}
//                                 >
//                                   VIDS User Interface
//                                 </Link>
//                               )}
//                             </Menu.Item>
//                             <Menu.Item>
//                               {({ active }) => (
//                                 <Link
//                                   to="/Incident"
//                                   className={classNames(
//                                     active ? 'bg-gray-800 text-white' : 'text-gray-700',
//                                     'block px-4 py-2 text-sm'
//                                   )}
//                                 >
//                                   Incident
//                                 </Link>
//                               )}
//                             </Menu.Item>
//                             <Menu.Item>
//                               {({ active }) => (
//                                 <Link
//                                   to="/VidsList"
//                                   className={classNames(
//                                     active ? 'bg-gray-800 text-white' : 'text-gray-700',
//                                     'block px-4 py-2 text-sm'
//                                   )}
//                                 >
//                                   List
//                                 </Link>
//                               )}
//                             </Menu.Item>
//                             <Menu.Item>
//                               {({ active }) => (
//                                 <Link
//                                   to="/ChartsPage"
//                                   className={classNames(
//                                     active ? 'bg-gray-800 text-white' : 'text-gray-700',
//                                     'block px-4 py-2 text-sm'
//                                   )}
//                                 >
//                                   Charts
//                                 </Link>
//                               )}
//                             </Menu.Item>
//                             ``
//                           </div>
//                         </Menu.Items>
//                       </Transition>
//                     </Menu>
//                     {navigation.map((item) => (
//                       <Link
//                         key={item.name}
//                         to={item.href}
//                         className={classNames(
//                           item.current ? 'bg-gray-900 text-white' : 'text-gray-300 hover:bg-gray-700 hover:text-white',
//                           'rounded-md px-3 py-2 text-sm font-medium'
//                         )}
//                         aria-current={item.current ? 'page' : undefined}
//                       >
//                         {item.name}
//                       </Link>
//                     ))}
//                   </div>
//                 </div>
//               </div>
//               <div className="absolute inset-y-0 right-0 flex items-center pr-2 sm:static sm:inset-auto sm:ml-6 sm:pr-0">
//                 <button
//                   type="button"
//                   className="rounded-full bg-gray-800 p-1 text-gray-400 hover:text-white focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-gray-800"
//                 >
//                   <span className="sr-only">View notifications</span>
//                   <BellIcon className="h-6 w-6" aria-hidden="true" />
//                 </button>
//                 {/* Profile dropdown */}
//                 <Menu as="div" className="relative ml-3">
//                   <div>
//                     <Menu.Button className="flex rounded-full bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-gray-800">
//                       <span className="sr-only">Open user menu</span>
//                       <UserCircleIcon className="h-6 w-6" aria-hidden="true" color="#FFFFFF" />
//                     </Menu.Button>
//                   </div>
//                   <Transition
//                     as={Fragment}
//                     enter="transition ease-out duration-100"
//                     enterFrom="transform opacity-0 scale-95"
//                     enterTo="transform opacity-100 scale-100"
//                     leave="transition ease-in duration-75"
//                     leaveFrom="transform opacity-100 scale-100"
//                     leaveTo="transform opacity-0 scale-95"
//                   >
//                     <Menu.Items className="absolute right-0 z-10 mt-2 w-48 origin-top-right rounded-md bg-white py-1 shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none">
//                       <Menu.Item>
//                         {({ active }) => (
//                           <a
//                             href="#"
//                             className={classNames(active ? 'bg-gray-100' : '', 'block px-4 py-2 text-sm text-gray-700')}
//                           >
//                             Your Profile
//                           </a>
//                         )}
//                       </Menu.Item>
//                       <Menu.Item>
//                         {({ active }) => (
//                           <a
//                             href="#"
//                             className={classNames(active ? 'bg-gray-100' : '', 'block px-4 py-2 text-sm text-gray-700')}
//                           >
//                             Settings
//                           </a>
//                         )}
//                       </Menu.Item>
//                       <Menu.Item>
//                         {({ active }) => (
//                           <a
//                             href="#"
//                             className={classNames(active ? 'bg-gray-100' : '', 'block px-4 py-2 text-sm text-gray-700')}
//                           >
//                             Sign out
//                           </a>
//                         )}
//                       </Menu.Item>
//                     </Menu.Items>
//                   </Transition>
//                 </Menu>
//               </div>
//             </div>
//           </div>

//           <Disclosure.Panel className="sm:hidden">
//             <div className="space-y-1 px-2 pb-3 pt-2">
//               {navigation.map((item) => (
//                 <Disclosure.Button
//                   key={item.name}
//                   as="a"
//                   href={item.href}
//                   className={classNames(
//                     item.current ? 'bg-gray-900 text-white' : 'text-gray-300 hover:bg-gray-700 hover:text-white',
//                     'block rounded-md px-3 py-2 text-base font-medium'
//                   )}
//                   aria-current={item.current ? 'page' : undefined}
//                 >
//                   {item.name}
//                 </Disclosure.Button>
//               ))}
//             </div>
//           </Disclosure.Panel>
//         </>
//       )}
//     </Disclosure>
//   )
// }
