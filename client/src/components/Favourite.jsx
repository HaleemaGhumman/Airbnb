import axios from "axios"
import { useEffect, useState, useContext } from "react"
import { Link } from "react-router-dom"
import { UserContext } from "../userContext"
import AccountNav from "./AccountNav"

const Favorites = () => {
  const [favorites, setFavorites] = useState([])
  const { user } = useContext(UserContext)

  useEffect(() => {
    if (user) {
      axios.get("/favorites").then(res => setFavorites(res.data))
    }
  }, [user])

  if (!user) {
    return <p className="text-center mt-10">Please login to view favorites</p>
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* ✅ Account Navigation Bar */}
      <AccountNav />

   <h1 className="text-3xl font-bold mb-6 mt-8 text-center">
  Your Favorite Places
</h1>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
        {favorites.length > 0 ? (
          favorites.map((place) => (
            <Link
              key={place._id}
              to={`/places/${place._id}`}
              className="border rounded-xl overflow-hidden"
            >
              {place.photos?.[0] && (
                <img
                  src={place.photos[0]}
                  alt={place.title}
                  className="h-48 w-full object-cover"
                />
              )}
              <div className="p-3">
                <h2 className="font-bold">{place.title}</h2>
                <p className="text-sm text-gray-500">{place.address}</p>
                <p className="mt-1 font-semibold">₹{place.price} / night</p>
              </div>
            </Link>
          ))
        ) : (
         <p className="text-center">
    You don’t have any favorites yet.
  </p>

        )}
      </div>
    </div>
  )
}

export default Favorites
