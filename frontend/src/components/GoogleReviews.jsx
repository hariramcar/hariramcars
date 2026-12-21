'use client';

import { IconStarFilled } from '@tabler/icons-react';
import useGoogleRating from '@/lib/useGoogleRating';

const REVIEWS = [
  {
    "author_name": "JASH KANTARIYA",
    "rating": 5,
    "text": "I recently purchased a used Honda City from this dealership, and I’m extremely satisfied. The car was fully inspected, well-maintained, and delivered on time. The team explained all details clearly and handled documentation professionally. Definitely the best pre-owned car experience I’ve had.",
    "relative_time_description": "7 months ago"
  },
  {
    "author_name": "RWn. Laxman Prajapati",
    "rating": 5,
    "text": "Best Car Deal Service. Thank You for Support and Suggesting proper car into my perfect Budget. Greatly Thanks to whole team. I hope every customer will take car from your hariram motors. I will recommend to all. Thank You",
    "relative_time_description": "7 months ago"
  },
  {
    "author_name": "NIMESH JAYANI",
    "rating": 5,
    "text": "Bought a pre-owned creta from hariram motors amazing experience",
    "relative_time_description": "7 months ago"
  },
  {
    "author_name": "Afeel Sojitra",
    "rating": 5,
    "text": "Great experience buying my pre-owned car here! The condition was exactly as promised and the staff was very helpful throughout the process",
    "relative_time_description": "7 months ago"
  },
  {
    "author_name": "#BB#BHARAT BHANUSHALI",
    "rating": 5,
    "text": "Staff is very co operating, also booked a car very well maintained and perfect condition",
    "relative_time_description": "8 months ago"
  },
  {
    "author_name": "Uttam Patel (UB & Company)",
    "rating": 4,
    "text": "Nice Place For Buy Second Hand Cars",
    "relative_time_description": "5 years ago"
  },
  {
    "author_name": "Chiren Bhorniya",
    "rating": 5,
    "text": "Awesome car.. Good service i am satisfied",
    "relative_time_description": "5 years ago"
  },
  {
    "author_name": "Abhay Kothiya",
    "rating": 4,
    "text": "Good collection and offer",
    "relative_time_description": "3 years ago"
  },
  {
    "author_name": "Aakib Dharar",
    "rating": 5,
    "text": "Getting a best deal on hariram moters owner was very friendly😊",
    "relative_time_description": "1 year ago"
  },
  {
    "author_name": "YOGESHSANGHANI GALAXYINSURANCE",
    "rating": 5,
    "text": "It's good old car delar and genuine car sell with commitment for a best car deal",
    "relative_time_description": "3 years ago"
  },
  {
    "author_name": "Srushti Italiya",
    "rating": 5,
    "text": "Good response 😇",
    "relative_time_description": "8 months ago"
  },
  {
    "author_name": "Niraj Btc",
    "rating": 5,
    "text": "Nice negotiation price",
    "relative_time_description": "3 years ago"
  },
  {
    "author_name": "SHREE GRAPHICS",
    "rating": 5,
    "text": "Very good",
    "relative_time_description": "4 years ago"
  },
  {
    "author_name": "Kevin Desai",
    "rating": 5,
    "text": "Great",
    "relative_time_description": "2 years ago"
  },
  {
    "author_name": "AppleWood Short Movie",
    "rating": 5,
    "text": "Absolutely fine",
    "relative_time_description": "5 years ago"
  },
  {
    "author_name": "Samjibhai Kapadi",
    "rating": 5,
    "text": "Ok",
    "relative_time_description": "2 years ago"
  }
];

// Sorted: highest rating first, then most recent
const SORTED = [...REVIEWS].sort((a, b) => b.rating - a.rating);

export default function GoogleReviews() {
  const { rating, reviewCount } = useGoogleRating();
  return (
    <section className="py-6 md:py-8 px-4 relative overflow-hidden bg-transparent transition-colors duration-500">
      <div className="max-w-[1600px] mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <svg className="w-7 h-7" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
            <h2 className="font-['Outfit'] font-bold text-xl md:text-2xl text-black dark:text-white">Google Reviews</h2>
            <span className="font-['Outfit'] font-bold text-xl md:text-2xl text-black dark:text-white">{rating.toFixed(1)}</span>
            <span className="flex gap-0.5 text-yellow-400">
              {[...Array(5)].map((_, i) => <IconStarFilled key={i} size={16} className={i < 4 ? '' : 'opacity-40'} />)}
            </span>
            <span className="text-sm text-gray-600 dark:text-gray-400">{reviewCount} reviews</span>
          </div>
          <a href="https://maps.app.goo.gl/MQEDgMYX1C7fbQdY6" target="_blank" rel="noopener noreferrer"
            className="text-sm font-bold text-purple-600 dark:text-purple-400 hover:underline">
            View all on Google →
          </a>
        </div>

        <div className="flex gap-3 overflow-x-auto pb-2 snap-x" style={{ scrollbarWidth: 'none' }}>
          {SORTED.map((review, i) => (
            <article key={i} className="snap-start shrink-0 w-[260px] sm:w-[300px] bg-white dark:bg-[#12121c] border border-gray-200 dark:border-white/10 rounded-2xl p-4 shadow-sm flex flex-col">
              <div className="flex items-center gap-2.5 mb-2">
                <span className="w-9 h-9 rounded-full bg-gradient-to-tr from-purple-600 to-blue-600 flex items-center justify-center font-['Outfit'] font-bold text-white text-sm shrink-0">
                  {review.author_name.charAt(0)}
                </span>
                <div className="min-w-0">
                  <h4 className="font-['Outfit'] font-bold text-sm text-black dark:text-white truncate">{review.author_name}</h4>
                  <span className="text-xs text-gray-500 dark:text-gray-400">{review.relative_time_description}</span>
                </div>
                <span className="ml-auto flex gap-0.5 text-yellow-500 shrink-0">
                  {[...Array(5)].map((_, j) => <IconStarFilled key={j} size={13} className={j < review.rating ? '' : 'opacity-25'} />)}
                </span>
              </div>
              <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed line-clamp-4">{review.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
