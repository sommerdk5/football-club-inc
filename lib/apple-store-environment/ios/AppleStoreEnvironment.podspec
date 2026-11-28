Pod::Spec.new do |s|
  s.name           = 'AppleStoreEnvironment'
  s.version        = '1.0.0'
  s.summary        = 'Reads the signed Apple app transaction environment.'
  s.description    = 'Fail-closed TestFlight sandbox detection for in-app purchase gating.'
  s.license        = { :type => 'MIT' }
  s.author         = 'Football Club Inc.'
  s.homepage       = 'https://as-studio.dk/footballclubinc/privacy.html'
  s.platforms      = { :ios => '15.1' }
  s.swift_version  = '5.9'
  s.source         = { :path => '.' }
  s.static_framework = true
  s.source_files   = '**/*.{h,m,mm,swift}'
  s.dependency 'ExpoModulesCore'
end
