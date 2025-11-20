import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { IoShieldCheckmark } from "react-icons/io5";

const Messidata = () => {
    const location = useLocation();
    const [testData] = useState(location.state.data); // Fetch user data from location
    const [selectedModule, setSelectedModule] = useState("");
    const [groupedActivities, setGroupedActivities] = useState({});
    const [uniqueModules, setUniqueModules] = useState([]);

    useEffect(() => {
        if (testData?.role_module_activities) {
            // **Filter out invalid entries where module_activity_details is null**
            const validActivities = testData.role_module_activities.filter(
                (activity) => activity.module_activity_details !== null
            );

            // Extract unique module names
            const modules = [...new Set(validActivities.map(activity => activity.module_activity_details.module_name))];
            setUniqueModules(modules);

            // Group activities by module
            const activitiesMap = {};
            validActivities.forEach(activity => {
                const moduleName = activity.module_activity_details.module_name;
                const activityName = activity.module_activity_details.activity_name;

                if (!activitiesMap[moduleName]) {
                    activitiesMap[moduleName] = [];
                }
                activitiesMap[moduleName].push(activityName);
            });

            setGroupedActivities(activitiesMap);
            setSelectedModule(modules[0] || ""); // Set first module as default
        }
    }, [testData]);


    const handleModuleChange = (e) => {
        setSelectedModule(e.target.value);
    };

    return (
        <div className="max-w-xl mx-auto bg-white shadow-lg rounded-lg p-6 border border-gray-200 mt-10">
            {/* Role Title */}
            <h2 className="text-xl font-semibold text-gray-800 mb-4 border-b pb-2">
                {`Role: ${testData.role_name}`}
            </h2>

            {/* Module Selection Dropdown */}
            <div className="mb-4">
                <label className="text-gray-700 font-medium block mb-1">Select Module:</label>
                <select
                    onChange={handleModuleChange}
                    value={selectedModule}
                    className="w-full p-2 border border-gray-300 rounded-md text-gray-800 focus:ring-2 focus:ring-blue-500 cursor-pointer"
                >
                    {uniqueModules.map((mod, index) => (
                        <option key={index} value={mod} className="p-2">
                            {mod}
                        </option>
                    ))}
                </select>
            </div>

            {/* Permissions List */}
            {selectedModule && (
                <div className="bg-gray-50 p-4 rounded-md border border-gray-300">
                    <h3 className="font-bold text-gray-800 mb-3 text-lg">
                        Permissions for {selectedModule}
                    </h3>
                    <ul className="space-y-2">
                        {groupedActivities[selectedModule]?.map((activityName, index) => (
                            <li key={index} className="flex items-center space-x-3 bg-white p-2 rounded-md shadow-sm border">
                                <IoShieldCheckmark />
                                <label className="text-gray-700 font-medium capitalize cursor-pointer">
                                    {activityName}
                                </label>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
};

export default Messidata;
