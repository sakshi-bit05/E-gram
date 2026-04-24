import React, { useEffect } from 'react';
import './About.css';

const AboutPage = ({ lang }) => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const profiles = [
    {
      img: '/Main (2).jpeg',
      name: 'सरपंच - सविता हिंदुराव सावंत',
      role: 'Sarpanch'
    },
    {
      img: '/Wise (2).jpeg',
      role: 'Upasarpanch',
      name: 'उपसरपंच - स्वप्नील मारुती सूर्यवंशी'
    }
  ];

  const sliderImages = [
    '/g2.jpeg',
    '/g3.jpeg',
    '/g4.jpeg'
  ];

  return (
    <div className="about-page">
      <div className="background-overlay"></div>
      {/* Profile Section */}
      <section className="profile-section">
        <div className="profile-container">
          {profiles.map((profile, index) => (
            <div key={index} className="profile-card">
              <div className="image-wrapper">
                <img src={profile.img} alt={profile.role} className="circular-image" />
              </div>
              <div className="name-highlight">
                <p className="marathi-name">{profile.name}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Slider Section */}
      <section className="slider-section">
        <div className="slider-container">
          <div className="slider-track">
            {/* Duplicating images for infinite scrolling */}
            {[...sliderImages, ...sliderImages, ...sliderImages].map((img, index) => (
              <div key={index} className="slide">
                <img src={img} alt={`Slide ${index}`} />
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default AboutPage;
