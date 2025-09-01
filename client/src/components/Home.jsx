import axios from 'axios'
import { React, useEffect, useState, useContext } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Loading from './Loading'
import AccountNav from './AccountNav'
import { UserContext } from '../userContext'
import { Heart } from "lucide-react"
import { FaFacebook, FaInstagram, FaTwitter, FaLinkedin } from "react-icons/fa";
const Index = () => {
  const [places, setPlaces] = useState([])
  const [loading , setLoading] = useState(true) 
  const { user } = useContext(UserContext)
  const [favorites, setFavorites] = useState([])
  const navigate = useNavigate()

  useEffect(() => {
    axios.get('/places').then(response => {
      setPlaces(response.data)
      setLoading(false)
    })
    if (user) {
      axios.get('/favorites').then(res => setFavorites(res.data))
    }
  }, [user])

  // ✅ Add/remove from favorites
  const toggleFavorite = async (placeId) => {
    if (!user) {
      alert("Please login to save favorites")
      navigate("/login")
      return
    }

    try {
      let updatedFavorites
      if (favorites.includes(placeId)) {
        // removeee it form fav
        await axios.delete(`/favorites/${placeId}`)
        updatedFavorites = favorites.filter(id => id !== placeId)
      } else {
      // add it
        await axios.post(`/favorites`, { placeId })
        updatedFavorites = [...favorites, placeId]
      }
      setFavorites(updatedFavorites)
    } catch (err) {
      console.error("Error updating favorites", err)
    }
  }

  const groupedPlaces = places.reduce((acc, place) => {
    const location = place.address?.split(",").pop().trim() || "Other"
    if (!acc[location]) acc[location] = []
    acc[location].push(place)
    return acc
  }, {})

  return (
    
    <div className="min-h-screen flex flex-col">
      {user && <AccountNav/>}
      {loading ? <Loading /> : null}

      <div className="flex-1">
        {Object.entries(groupedPlaces).map(([location, locPlaces]) => (
          <div key={location} className="mb-12">
            <h2 className="text-2xl font-bold mb-4 mt-9">
              Popular homes in {location} &gt;
            </h2>

          {/* hori scroll con */}
            <div className="flex gap-6 overflow-x-auto pb-4">
              {locPlaces.map((place, index) => (
                <div
                  key={index}
                  className="min-w-[250px] max-w-[250px] flex-shrink-0"
                >
                  <div className="relative bg-gray-200 rounded-2xl overflow-hidden">
                    {place.photos?.[0] && (
                      <Link to={"/places/" + place._id}>
                        <img
                          className="object-cover aspect-square w-full h-[200px]"
                          src={place.photos[0]}
                          alt=""
                        />
                      </Link>
                    )}
                    {/*  Favorite Button */}
                    <button
                      onClick={() => toggleFavorite(place._id)}
                      className={`absolute top-2 right-2 p-2 rounded-full bg-white shadow ${
                        favorites.includes(place._id)
                          ? "text-red-500"
                          : "text-gray-400"
                      }`}
                    >
                      <Heart
                        className={`w-5 h-5 ${
                          favorites.includes(place._id) ? "fill-red-500" : ""
                        }`}
                      />
                    </button>

                    {/* Badge */}
                    <span className="absolute top-2 left-2 bg-white text-xs font-semibold px-2 py-1 rounded-full shadow">
                      Guest favorite
                    </span>
                  </div>
                  <h3 className="mt-2 font-bold truncate">{place.title}</h3>
                  <p className="text-sm text-gray-500 truncate">
                    {place.address}
                  </p>
                  <div className="mt-1 text-sm">
                    <span className="font-bold">₹{place.price}</span> / night
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

           {/* ✅ Footer */}
   <footer className="bg-gray-900 text-gray-300 py-8 border-t border-gray-700">
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 px-6">
          {/* Support */}
          <div>
            <h4 className="font-bold mb-4 text-white text-lg">Support</h4>
            <ul className="space-y-2 text-sm">
              <li><a href="#" className="hover:underline">Help Center</a></li>
              <li><a href="#" className="hover:underline">AirCover</a></li>
              <li><a href="#" className="hover:underline">Cancellation options</a></li>
              <li><a href="#" className="hover:underline">Neighborhood concerns</a></li>
            </ul>
          </div>

          {/* Hosting */}
          <div>
            <h4 className="font-bold mb-4 text-white text-lg">Hosting</h4>
            <ul className="space-y-2 text-sm">
              <li><a href="#" className="hover:underline">Airbnb your home</a></li>
              <li><a href="#" className="hover:underline">Hosting resources</a></li>
              <li><a href="#" className="hover:underline">Community forum</a></li>
            </ul>
          </div>

          {/* Airbnb */}
          <div>
            <h4 className="font-bold mb-4 text-white text-lg">Airbnb</h4>
            <ul className="space-y-2 text-sm">
              <li><a href="#" className="hover:underline">Newsroom</a></li>
              <li><a href="#" className="hover:underline">Careers</a></li>
              <li><a href="#" className="hover:underline">Investors</a></li>
              <li><a href="#" className="hover:underline">Gift cards</a></li>
            </ul>
          </div>

          {/* Social Media */}
          <div>
            <h4 className="font-bold mb-4 text-white text-lg">Follow us</h4>
            <div className="flex gap-5 text-2xl">
              <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" className="hover:text-blue-500">
                <FaFacebook />
              </a>
              <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="hover:text-pink-500">
                <FaInstagram />
              </a>
              <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" className="hover:text-sky-500">
                <FaTwitter />
              </a>
              <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className="hover:text-blue-700">
                <FaLinkedin />
              </a>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-gray-700 mt-10 pt-6 text-center text-sm text-gray-500">
          <p>© 2025 Airbnb · 
            <a href="#" className="hover:underline ml-2">Terms</a> · 
            <a href="#" className="hover:underline ml-2">Sitemap</a> · 
            <a href="#" className="hover:underline ml-2">Privacy</a> · 
            <a href="#" className="hover:underline ml-2">Your Privacy Choices</a>
          </p>
        </div>
      </footer>

    </div>
  )
}

export default Index
