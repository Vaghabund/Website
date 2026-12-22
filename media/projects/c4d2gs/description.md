C4D2GS is a Cinema 4D plugin that turns any 3D object into a dataset for Gaussian Splatting. It places a rig of virtual cameras around the object and exports everything a reconstruction needs: camera poses, a sparse point cloud and the image sequence, in the COLMAP format that splatting tools expect.

The whole process stays inside Cinema 4D: pick an object, set the capture radius and output folder, build and export, then render. Points facing away from a camera are filtered out of its view, so the synthetic captures behave more like real photographs.

The project came from wanting to test Gaussian Splats on controlled 3D geometry, without a physical capture stage. Building it meant learning the COLMAP format, camera model math and Cinema 4D's Python SDK at the same time.

C4D2GS is free to download from GitHub and Gumroad.
